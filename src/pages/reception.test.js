import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'

const services = vi.hoisted(() => ({
  listEvents: vi.fn(),
  prevalidate: vi.fn(),
  confirmCheckIn: vi.fn(),
}))

vi.mock('../services/events.js', () => ({ listEvents: services.listEvents }))
vi.mock('../services/check-in.js', () => ({ prevalidate: services.prevalidate, confirmCheckIn: services.confirmCheckIn }))
vi.mock('../components/toast.js', () => ({ showToast: vi.fn() }))
vi.mock('../components/qr-scanner.js', () => ({
  QrScanner: class {
    constructor(_elementId, onResult) { this.onResult = onResult }
    async start() { await this.onResult('a'.repeat(64)) }
    resume() {}
    async stop() {}
  },
}))

describe('recepción con pases para varias personas', () => {
  beforeEach(() => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>')
    vi.stubGlobal('window', dom.window)
    vi.stubGlobal('document', dom.window.document)
    vi.stubGlobal('Option', dom.window.Option)
    services.listEvents.mockResolvedValue([{ id: '123e4567-e89b-42d3-a456-426614174000', event_name: 'XV', event_date: '2027-03-20T20:00:00Z' }])
    services.prevalidate.mockResolvedValue({ guest_name: 'Familia Pérez', status: 'available', party_size: 4, checked_in_count: 0, remaining_count: 4 })
    services.confirmCheckIn.mockResolvedValue({ status: 'confirmed', admitted_count: 3, remaining_count: 1 })
    vi.clearAllMocks()
  })

  it('muestra lugares restantes y confirma solo quienes asistieron', async () => {
    const { receptionPage } = await import('./reception.js')
    const page = await receptionPage()
    document.body.append(page)
    page.querySelector('[data-start]').click()
    await vi.waitFor(() => expect(page.querySelector('[data-name]').textContent).toBe('Familia Pérez'))
    expect(page.querySelector('[data-capacity]').textContent).toBe('Invitación válida para 4 personas')
    expect(page.querySelector('[data-attendee-count]').textContent).toBe('4')
    page.querySelector('[data-decrease]').click()
    expect(page.querySelector('[data-attendee-count]').textContent).toBe('3')
    page.querySelector('[data-confirm]').click()
    await vi.waitFor(() => expect(services.confirmCheckIn).toHaveBeenCalledOnce())
    expect(services.confirmCheckIn).toHaveBeenCalledWith('123e4567-e89b-42d3-a456-426614174000', 'a'.repeat(64), 3)
    expect(page.querySelector('[data-status]').textContent).toContain('Queda 1 persona pendiente')
  })
})
