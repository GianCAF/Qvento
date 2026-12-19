import { describe, expect, it } from 'vitest'
import { validateInvitationMedia } from './invitation-media.js'

describe('validateInvitationMedia', () => {
  it('accepts supported image and audio files', () => {
    expect(validateInvitationMedia({ type: 'image/png', size: 1024 }, 'image')).toBe(true)
    expect(validateInvitationMedia({ type: 'audio/mpeg', size: 1024 }, 'audio')).toBe(true)
  })

  it('rejects unsafe types and oversized files', () => {
    expect(() => validateInvitationMedia({ type: 'image/svg+xml', size: 100 }, 'image')).toThrow('formato')
    expect(() => validateInvitationMedia({ type: 'audio/mpeg', size: (15 * 1024 * 1024) + 1 }, 'audio')).toThrow('15 MB')
  })
})
