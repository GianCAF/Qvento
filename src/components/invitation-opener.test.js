import { describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { renderInvitationOpener } from './invitation-opener.js'

describe('renderInvitationOpener', () => {
  it('inicia la apertura con el toque antes de revelar la invitación', () => {
    vi.useFakeTimers()
    const dom = new JSDOM('<main></main>')
    const main = dom.window.document.querySelector('main')
    const onOpen = vi.fn()
    const onOpened = vi.fn()
    const opener = renderInvitationOpener(main, { initial: 'María', onOpen, onOpened })
    const button = opener.querySelector('button')
    expect(button.textContent).toContain('Toca para abrir tu invitación')
    expect(opener.querySelector('.envelope-filigree')).not.toBeNull()
    expect(opener.querySelector('.envelope-bow')).not.toBeNull()
    expect(opener.querySelectorAll('.envelope-bow-cream')).toHaveLength(5)
    expect(opener.querySelector('.envelope-body-fold')).not.toBeNull()
    expect(opener.querySelector('.envelope-flap-paper')).not.toBeNull()
    expect(opener.querySelector('.envelope-seal-mark').textContent).toBe('M')
    button.click()
    expect(onOpen).toHaveBeenCalledOnce()
    expect(opener.classList.contains('is-opening')).toBe(true)
    vi.advanceTimersByTime(1450)
    expect(onOpened).toHaveBeenCalledOnce()
    expect(main.querySelector('.invitation-opener')).toBeNull()
    vi.useRealTimers()
  })
})
