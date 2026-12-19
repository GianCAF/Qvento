begin;

alter table public.events
  add column invitation_audio_path text,
  add column invitation_image_path text,
  add column invitation_image_position text not null default 'bottom-right'
    constraint events_invitation_image_position_check check (
      invitation_image_position in ('top-left', 'top-right', 'center', 'bottom-left', 'bottom-right')
    );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('invitation-images', 'invitation-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('invitation-audio', 'invitation-audio', true, 15728640, array['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-wav'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy invitation_media_insert on storage.objects for insert to authenticated
with check (
  bucket_id in ('invitation-images', 'invitation-audio')
  and public.can_manage_event(((storage.foldername(name))[1])::uuid)
);

create policy invitation_media_update on storage.objects for update to authenticated
using (
  bucket_id in ('invitation-images', 'invitation-audio')
  and public.can_manage_event(((storage.foldername(name))[1])::uuid)
)
with check (
  bucket_id in ('invitation-images', 'invitation-audio')
  and public.can_manage_event(((storage.foldername(name))[1])::uuid)
);

create policy invitation_media_delete on storage.objects for delete to authenticated
using (
  bucket_id in ('invitation-images', 'invitation-audio')
  and public.can_manage_event(((storage.foldername(name))[1])::uuid)
);

drop function public.get_public_invitation(text);

create function public.get_public_invitation(p_token text)
returns table(
  guest_name text, party_size smallint, event_name text, celebrant_name text,
  event_date timestamptz, event_address text, event_description text,
  dress_code text, invitation_message text, invitation_theme jsonb,
  invitation_audio_path text, invitation_image_path text,
  invitation_image_position text, access_status text
)
language sql stable security definer set search_path = '' as $$
  select g.full_name, g.party_size, e.event_name, e.celebrant_name, e.event_date,
    e.event_address, e.event_description, e.dress_code, e.invitation_message,
    e.invitation_theme, e.invitation_audio_path, e.invitation_image_path,
    e.invitation_image_position,
    case when g.is_revoked then 'revoked' when g.archived then 'used' else 'available' end
  from public.guests g join public.events e on e.id = g.event_id
  where g.invitation_token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
    and length(p_token) = 64 and e.status <> 'cancelled'
$$;

revoke execute on function public.get_public_invitation(text) from public;
grant execute on function public.get_public_invitation(text) to anon, authenticated;
grant update(invitation_audio_path, invitation_image_path, invitation_image_position) on public.events to authenticated;

commit;
