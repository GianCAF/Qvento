import { describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { enableInvitationAudio } from './invitation-audio.js'

describe('enableInvitationAudio', () => {
  it('reintenta tras un bloqueo de autoplay hasta que una interacción permite reproducir', async () => {
    const dom = new JSDOM('<main><audio></audio></main>')
    const main = dom.window.document.querySelector('main')
    const audio = main.querySelector('audio')
    audio.play = vi.fn()
      .mockRejectedValueOnce(new Error('NotAllowedError'))
      .mockResolvedValueOnce(undefined)
    const playback = enableInvitationAudio(audio, main)
    expect(await playback.play()).toBe(false)
    main.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }))
    await vi.waitFor(() => expect(audio.play).toHaveBeenCalledTimes(2))
    expect(audio.autoplay).toBe(true)
    expect(audio.loop).toBe(true)
    expect(audio.preload).toBe('auto')
  })
})
