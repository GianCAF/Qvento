import { requireSupabase, unwrap } from './supabase.js'

export const INVITATION_IMAGE_BUCKET = 'invitation-images'
export const INVITATION_AUDIO_BUCKET = 'invitation-audio'

const MEDIA_RULES = {
  image: {
    bucket: INVITATION_IMAGE_BUCKET,
    maxBytes: 5 * 1024 * 1024,
    types: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
    label: 'La imagen',
  },
  audio: {
    bucket: INVITATION_AUDIO_BUCKET,
    maxBytes: 15 * 1024 * 1024,
    types: new Set(['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/x-wav']),
    label: 'La canción',
  },
}

const EXTENSIONS = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav',
}

export function validateInvitationMedia(file, kind) {
  const rule = MEDIA_RULES[kind]
  if (!rule) throw new Error('Tipo de archivo no compatible.')
  if (!rule.types.has(file?.type)) throw new Error(`${rule.label} tiene un formato no compatible.`)
  if (file.size > rule.maxBytes) throw new Error(`${rule.label} supera el límite de ${rule.maxBytes / 1024 / 1024} MB.`)
  return true
}

export async function uploadInvitationMedia(eventId, file, kind) {
  validateInvitationMedia(file, kind)
  const rule = MEDIA_RULES[kind]
  const path = `${eventId}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`
  unwrap(await requireSupabase().storage.from(rule.bucket).upload(path, file, { contentType: file.type, upsert: false }))
  return path
}

export async function removeInvitationMedia(path, kind) {
  if (!path) return
  const rule = MEDIA_RULES[kind]
  unwrap(await requireSupabase().storage.from(rule.bucket).remove([path]))
}

export function invitationMediaUrl(path, kind) {
  if (!path) return null
  const rule = MEDIA_RULES[kind]
  return requireSupabase().storage.from(rule.bucket).getPublicUrl(path).data.publicUrl
}
