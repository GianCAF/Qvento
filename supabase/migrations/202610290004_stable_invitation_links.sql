begin;

create schema qvento_private;
revoke all on schema qvento_private from public, anon, authenticated;

create table qvento_private.invitation_links (
  guest_id uuid primary key references public.guests(id) on delete cascade,
  token text not null unique
);
revoke all on qvento_private.invitation_links from public, anon, authenticated;

-- Existing passes retain their current hash. The shareable link resolves to that
-- same guest and check-in record, including any places already used.
create function qvento_private.invitation_lookup_hash(p_token text)
returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select g.invitation_token_hash
     from qvento_private.invitation_links l
     join public.guests g on g.id = l.guest_id
     where l.token = p_token),
    encode(extensions.digest(p_token, 'sha256'), 'hex')
  )
$$;
revoke execute on function qvento_private.invitation_lookup_hash(text) from public, anon, authenticated;

create or replace function public.issue_guest_invitation(p_guest_id uuid)
returns table(token text, guest_id uuid, event_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  target_event uuid;
  existing_hash text;
  share_token text;
begin
  select g.event_id, g.invitation_token_hash into target_event, existing_hash
  from public.guests g where g.id = p_guest_id for update;

  if target_event is null or not public.can_manage_event(target_event) then
    raise exception 'not_authorized';
  end if;

  select l.token into share_token
  from qvento_private.invitation_links l where l.guest_id = p_guest_id;

  if share_token is null then
    share_token := encode(extensions.gen_random_bytes(32), 'hex');
    insert into qvento_private.invitation_links(guest_id, token)
    values (p_guest_id, share_token);

    if existing_hash is null then
      update public.guests g
      set invitation_token_hash = encode(extensions.digest(share_token, 'sha256'), 'hex')
      where g.id = p_guest_id;
    end if;
  end if;

  return query select share_token, p_guest_id, target_event;
end;
$$;

create or replace function public.get_public_invitation(p_token text)
returns table(
  guest_name text, party_size smallint, event_name text, celebrant_name text,
  event_date timestamptz, event_address text, event_description text,
  has_mass boolean, mass_location text, mass_time time,
  dress_code text, show_dress_code boolean, invitation_message text, invitation_theme jsonb,
  invitation_audio_path text, invitation_image_path text,
  invitation_image_position text, invitation_image_sections text[], access_status text
)
language sql stable security definer set search_path = '' as $$
  select g.full_name, g.party_size, e.event_name, e.celebrant_name, e.event_date,
    e.event_address, e.event_description, e.has_mass, e.mass_location, e.mass_time,
    e.dress_code, e.show_dress_code, e.invitation_message, e.invitation_theme,
    e.invitation_audio_path, e.invitation_image_path, e.invitation_image_position,
    e.invitation_image_sections,
    case when g.is_revoked then 'revoked' when g.archived then 'used' else 'available' end
  from public.guests g join public.events e on e.id = g.event_id
  where g.invitation_token_hash = qvento_private.invitation_lookup_hash(p_token)
    and length(p_token) = 64 and e.status <> 'cancelled'
$$;

create or replace function public.prevalidate_invitation(p_event_id uuid, p_token text)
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
    and g.invitation_token_hash = qvento_private.invitation_lookup_hash(p_token);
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
  where g.event_id = p_event_id and g.invitation_token_hash = qvento_private.invitation_lookup_hash(p_token)
    and g.archived = false and g.is_revoked = false
  returning g.* into claimed;
  if claimed.id is not null then
    insert into public.check_in_logs(event_id, guest_id, receptionist_id, result, attendee_count)
    values (p_event_id, claimed.id, auth.uid(), 'authorized', claimed.party_size);
    return query select claimed.id, claimed.full_name, 'confirmed'::text, claimed.checked_in_at; return;
  end if;
  select g.* into known from public.guests g where g.event_id = p_event_id
    and g.invitation_token_hash = qvento_private.invitation_lookup_hash(p_token);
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

create or replace function public.confirm_guest_party_check_in(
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
    and g.invitation_token_hash = qvento_private.invitation_lookup_hash(p_token)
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
    and g.invitation_token_hash = qvento_private.invitation_lookup_hash(p_token);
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

commit;
