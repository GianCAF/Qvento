begin;

alter table public.events
  add column invitation_image_sections text[] not null
    default array['welcome', 'message', 'details']::text[]
    constraint events_invitation_image_sections_check check (
      invitation_image_sections <@ array['welcome', 'message', 'details', 'pass']::text[]
    ),
  add column show_dress_code boolean not null default true;

drop function public.get_public_invitation(text);

create function public.get_public_invitation(p_token text)
returns table(
  guest_name text, party_size smallint, event_name text, celebrant_name text,
  event_date timestamptz, event_address text, event_description text,
  dress_code text, show_dress_code boolean, invitation_message text, invitation_theme jsonb,
  invitation_audio_path text, invitation_image_path text,
  invitation_image_position text, invitation_image_sections text[], access_status text
)
language sql stable security definer set search_path = '' as $$
  select g.full_name, g.party_size, e.event_name, e.celebrant_name, e.event_date,
    e.event_address, e.event_description, e.dress_code, e.show_dress_code,
    e.invitation_message, e.invitation_theme, e.invitation_audio_path,
    e.invitation_image_path, e.invitation_image_position, e.invitation_image_sections,
    case when g.is_revoked then 'revoked' when g.archived then 'used' else 'available' end
  from public.guests g join public.events e on e.id = g.event_id
  where g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and length(p_token) = 64 and e.status <> 'cancelled'
$$;

revoke execute on function public.get_public_invitation(text) from public;
grant execute on function public.get_public_invitation(text) to anon, authenticated;
grant update(invitation_image_sections, show_dress_code) on public.events to authenticated;

commit;
