begin;

alter table public.guests
  add column checked_in_count smallint not null default 0;

update public.guests
set checked_in_count = party_size
where archived = true;

alter table public.guests
  add constraint guests_checked_in_count_range check (
    checked_in_count between 0 and party_size
  );

alter table public.check_in_logs
  add column attendee_count smallint
    constraint check_in_logs_attendee_count_positive check (
      attendee_count is null or attendee_count between 1 and 99
    );

create or replace function public.protect_guest_security_fields() returns trigger
language plpgsql as $$
begin
  new.invitation_token_hash = null;
  new.archived = false;
  new.is_revoked = false;
  new.checked_in_count = 0;
  new.checked_in_at = null;
  new.checked_in_by = null;
  return new;
end;
$$;

drop function public.prevalidate_invitation(uuid, text);

create function public.prevalidate_invitation(p_event_id uuid, p_token text)
returns table(
  guest_id uuid, guest_name text, status text, party_size smallint,
  checked_in_count smallint, remaining_count smallint
)
language plpgsql security definer set search_path = '' as $$
declare known public.guests; resolved text;
begin
  if not public.can_check_in_event(p_event_id) then
    return query select null::uuid, null::text, 'unauthorized'::text, null::smallint, null::smallint, null::smallint; return;
  end if;
  select g.* into known from public.guests g where g.event_id = p_event_id
    and g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  resolved := case
    when known.id is null then 'invalid'
    when known.is_revoked then 'revoked'
    when known.archived or known.checked_in_count >= known.party_size then 'used'
    else 'available'
  end;
  insert into public.check_in_logs(event_id, guest_id, receptionist_id, result)
  values (p_event_id, known.id, auth.uid(), (case resolved when 'available' then 'prevalidated' else resolved end)::public.check_in_result);
  return query select known.id, known.full_name, resolved, known.party_size,
    known.checked_in_count, greatest(known.party_size - known.checked_in_count, 0)::smallint;
end;
$$;

create or replace function public.confirm_guest_check_in(p_event_id uuid, p_token text)
returns table(guest_id uuid, guest_name text, status text, checked_in_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare claimed public.guests; known public.guests;
begin
  if not public.can_check_in_event(p_event_id) then
    return query select null::uuid, null::text, 'unauthorized'::text, null::timestamptz; return;
  end if;
  update public.guests g set archived = true, checked_in_count = g.party_size,
    checked_in_at = now(), checked_in_by = auth.uid()
  where g.event_id = p_event_id and g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and g.archived = false and g.is_revoked = false
  returning g.* into claimed;
  if claimed.id is not null then
    insert into public.check_in_logs(event_id, guest_id, receptionist_id, result, attendee_count)
    values (p_event_id, claimed.id, auth.uid(), 'authorized', claimed.party_size);
    return query select claimed.id, claimed.full_name, 'confirmed'::text, claimed.checked_in_at; return;
  end if;
  select g.* into known from public.guests g where g.event_id = p_event_id
    and g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if known.id is null then
    insert into public.check_in_logs(event_id, guest_id, receptionist_id, result) values (p_event_id, null, auth.uid(), 'invalid');
    return query select null::uuid, null::text, 'invalid'::text, null::timestamptz;
  else
    insert into public.check_in_logs(event_id, guest_id, receptionist_id, result)
    values (p_event_id, known.id, auth.uid(), case when known.is_revoked then 'revoked' else 'used' end);
    return query select known.id, known.full_name, case when known.is_revoked then 'revoked' else 'used' end, known.checked_in_at;
  end if;
end;
$$;

create function public.confirm_guest_party_check_in(
  p_event_id uuid, p_token text, p_attendee_count smallint
)
returns table(
  guest_id uuid, guest_name text, status text, checked_in_at timestamptz,
  party_size smallint, checked_in_count smallint, remaining_count smallint,
  admitted_count smallint
)
language plpgsql security definer set search_path = '' as $$
declare claimed public.guests; known public.guests; resolved text;
begin
  if not public.can_check_in_event(p_event_id) then
    return query select null::uuid, null::text, 'unauthorized'::text, null::timestamptz,
      null::smallint, null::smallint, null::smallint, null::smallint; return;
  end if;

  update public.guests g set
    checked_in_count = g.checked_in_count + p_attendee_count,
    archived = g.checked_in_count + p_attendee_count >= g.party_size,
    checked_in_at = now(),
    checked_in_by = auth.uid()
  where g.event_id = p_event_id
    and g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and g.archived = false and g.is_revoked = false
    and p_attendee_count between 1 and (g.party_size - g.checked_in_count)
  returning g.* into claimed;

  if claimed.id is not null then
    insert into public.check_in_logs(event_id, guest_id, receptionist_id, result, attendee_count)
    values (p_event_id, claimed.id, auth.uid(), 'authorized', p_attendee_count);
    return query select claimed.id, claimed.full_name, 'confirmed'::text, claimed.checked_in_at,
      claimed.party_size, claimed.checked_in_count,
      greatest(claimed.party_size - claimed.checked_in_count, 0)::smallint, p_attendee_count;
    return;
  end if;

  select g.* into known from public.guests g where g.event_id = p_event_id
    and g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  resolved := case
    when known.id is null then 'invalid'
    when known.is_revoked then 'revoked'
    when known.archived or known.checked_in_count >= known.party_size then 'used'
    else 'invalid_count'
  end;
  insert into public.check_in_logs(event_id, guest_id, receptionist_id, result)
  values (p_event_id, known.id, auth.uid(),
    (case when resolved = 'invalid_count' then 'invalid' else resolved end)::public.check_in_result);
  return query select known.id, known.full_name, resolved, known.checked_in_at,
    known.party_size, known.checked_in_count,
    greatest(known.party_size - known.checked_in_count, 0)::smallint, null::smallint;
end;
$$;

revoke execute on function public.prevalidate_invitation(uuid, text) from public;
revoke execute on function public.confirm_guest_party_check_in(uuid, text, smallint) from public;
grant execute on function public.prevalidate_invitation(uuid, text) to authenticated;
grant execute on function public.confirm_guest_party_check_in(uuid, text, smallint) to authenticated;

commit;
