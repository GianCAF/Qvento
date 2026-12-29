import { afterEach, describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'

vi.mock('../services/guests.js', () => ({
  getPublicInvitation: vi.fn().mockResolvedValue({
    guest_name: 'Invitada', party_size: 1, event_name: 'Mis quince años', celebrant_name: 'María',
    event_date: '2027-03-20T20:00:00.000Z', event_address: 'Salón de fiestas', event_description: null,
    has_mass: true, mass_location: 'Parroquia de San José', mass_time: '18:00:00',
    dress_code: 'Formal', show_dress_code: false, invitation_message: 'Te espero', invitation_theme: {}, invitation_audio_path: null,
    invitation_image_path: 'evento/decorativa.webp', invitation_image_position: 'bottom-right',
    invitation_image_sections: ['welcome', 'message', 'details'], access_status: 'available',
  }),
}))
vi.mock('../services/invitation-media.js', () => ({ invitationMediaUrl: vi.fn((path, kind) => kind === 'image' && path ? 'https://qvento.test/decorativa.webp' : null) }))
vi.mock('../components/qr-generator.js', () => ({ renderQr: vi.fn().mockResolvedValue(undefined) }))

describe('invitationPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra el sobre sellado antes del contenido', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'https://qvento.test' })
    vi.stubGlobal('window', dom.window)
    vi.stubGlobal('document', dom.window.document)
    vi.stubGlobal('ResizeObserver', class { observe() {} })
    dom.window.requestAnimationFrame = (callback) => callback()
    const { invitationPage } = await import('./invitation.js')
    const main = await invitationPage('a'.repeat(64))
    dom.window.document.querySelector('#app').append(main)
    expect(main.classList.contains('is-sealed')).toBe(true)
    expect(main.querySelector('.invitation-opener')).toBeNull()
    expect(dom.window.document.querySelector('body > .invitation-opener')).not.toBeNull()
    expect(dom.window.document.querySelector('.invitation-opener-message').textContent).toBe('Toca para abrir tu invitación')
    expect(main.querySelector('.scene-track').hidden).toBe(true)
    expect(main.querySelector('.scene-navigation').hidden).toBe(true)
    expect(main.querySelectorAll('.scene-card')).toHaveLength(4)
    expect(main.querySelectorAll('.scene-card > .scene-card-bow')).toHaveLength(4)
    expect(main.querySelector('.dress-code')).toBeNull()
    const mass = main.querySelector('[data-section="details"] .scene-mass')
    expect(mass.textContent).toContain('Parroquia de San José')
    expect(mass.lastElementChild.classList.contains('scene-schedule-time')).toBe(true)
    const reception = mass.nextElementSibling
    expect(reception.classList.contains('scene-reception')).toBe(true)
    expect(reception.firstElementChild.textContent).toBe('Recepción')
    expect(reception.lastElementChild.classList.contains('scene-schedule-time')).toBe(true)
    expect(main.querySelector('.invitation-decoration')).toBeNull()
    expect(dom.window.document.querySelector('body > .invitation-decoration')).not.toBeNull()
    const timers = []
    dom.window.clearTimeout = vi.fn()
    dom.window.setTimeout = (callback, delay) => {
      const id = timers.length + 1
      timers.push({ callback, delay, id })
      if (delay === 1450 || delay === 850) callback()
      return id
    }
    dom.window.document.querySelector('.invitation-opener-button').click()
    expect(main.querySelector('.scene-track').hidden).toBe(false)
    expect(main.querySelector('.scene-navigation').hidden).toBe(false)
    expect(dom.window.document.querySelector('.invitation-opener')).toBeNull()
    const decoration = dom.window.document.querySelector('body > .invitation-decoration')
    expect(decoration.hidden).toBe(false)
    const automaticAdvance = timers.find((timer) => timer.delay === 10_000)
    expect(automaticAdvance).toBeDefined()
    automaticAdvance.callback()
    expect(main.querySelector('.scene-progress').textContent).toBe('2 / 4')
    const readingTimer = timers.at(-1)
    expect(readingTimer.delay).toBe(Math.ceil(2 * 60_000 / 82))
    const timerCount = timers.length
    main.dispatchEvent(new dom.window.Event('wheel'))
    expect(timers).toHaveLength(timerCount)
    readingTimer.callback()
    expect(main.querySelector('.scene-progress').textContent).toBe('3 / 4')
    expect(timers.at(-1).delay).toBe(10_000)
    const next = main.querySelector('.scene-arrow-next')
    next.click()
    expect(decoration.hidden).toBe(true)
  })
})
