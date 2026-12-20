begin;

alter table public.events
  add column has_mass boolean not null default false,
  add column mass_location text
    constraint events_mass_location_length check (
      mass_location is null or length(trim(mass_location)) between 1 and 300
    ),
  add column mass_time time,
  add constraint events_mass_information_check check (
    not has_mass or (mass_location is not null and mass_time is not null)
  );

drop function public.create_event(text, text, timestamptz, text, text, text, jsonb, text);

create function public.create_event(
  p_celebrant_name text, p_event_name text, p_event_date timestamptz,
  p_event_address text, p_event_description text default null,
  p_invitation_message text default null, p_invitation_theme jsonb default '{}'::jsonb,
  p_dress_code text default null, p_has_mass boolean default false,
  p_mass_location text default null, p_mass_time time default null
) returns public.events
language plpgsql security definer set search_path = '' as $$
declare created public.events;
begin
  if public.current_profile_role() not in ('admin', 'superadmin') then raise exception 'not_authorized'; end if;
  insert into public.events(
    admin_id, celebrant_name, event_name, event_date, event_address,
    event_description, invitation_message, invitation_theme, dress_code,
    has_mass, mass_location, mass_time
  ) values (
    auth.uid(), trim(p_celebrant_name), trim(p_event_name), p_event_date,
    trim(p_event_address), p_event_description, p_invitation_message,
    coalesce(p_invitation_theme, '{}'::jsonb), nullif(trim(p_dress_code), ''),
    coalesce(p_has_mass, false),
    case when coalesce(p_has_mass, false) then nullif(trim(p_mass_location), '') else null end,
    case when coalesce(p_has_mass, false) then p_mass_time else null end
  )
  returning * into created;
  return created;
end;
$$;

drop function public.get_public_invitation(text);

create function public.get_public_invitation(p_token text)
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
  where g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and length(p_token) = 64 and e.status <> 'cancelled'
$$;

revoke execute on function public.create_event(text, text, timestamptz, text, text, text, jsonb, text, boolean, text, time) from public;
revoke execute on function public.get_public_invitation(text) from public;
grant execute on function public.create_event(text, text, timestamptz, text, text, text, jsonb, text, boolean, text, time) to authenticated;
grant execute on function public.get_public_invitation(text) to anon, authenticated;
grant update(has_mass, mass_location, mass_time) on public.events to authenticated;

commit;
