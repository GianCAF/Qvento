import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'

const event = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  celebrant_name: 'María',
  event_name: 'Mis quince años',
  event_date: '2027-03-20T20:00:00.000Z',
  event_address: 'Salón de fiestas',
  event_description: 'Una noche especial',
  has_mass: true,
  mass_location: 'Parroquia de San José',
  mass_time: '18:00:00',
  dress_code: 'Formal',
  invitation_message: 'Te esperamos',
}

const services = vi.hoisted(() => ({
  createEvent: vi.fn(),
  getEvent: vi.fn(),
  listEvents: vi.fn(),
  updateEvent: vi.fn(),
}))
const navigation = vi.hoisted(() => ({ navigate: vi.fn() }))

vi.mock('../services/events.js', () => services)
vi.mock('../router.js', () => navigation)
vi.mock('../components/toast.js', () => ({ showToast: vi.fn() }))

describe('eventos', () => {
  beforeEach(() => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://qvento.test/admin/eventos' })
    vi.stubGlobal('window', dom.window)
    vi.stubGlobal('document', dom.window.document)
    vi.stubGlobal('FormData', dom.window.FormData)
    services.getEvent.mockResolvedValue(event)
    services.listEvents.mockResolvedValue([event])
    services.updateEvent.mockResolvedValue(event)
    vi.clearAllMocks()
  })

  it('muestra el botón Editar en cada evento existente', async () => {
    const { eventsPage } = await import('./events.js')
    const page = await eventsPage()
    const edit = page.querySelector(`a[href="/admin/eventos/${event.id}/editar"]`)
    expect(edit?.textContent).toBe('Editar')
  })

  it('carga los datos existentes y guarda las correcciones', async () => {
    const { editEventPage } = await import('./events.js')
    const page = await editEventPage(event.id)
    const form = page.querySelector('form')
    expect(form.elements.namedItem('celebrant_name').value).toBe('María')
    expect(form.elements.namedItem('event_name').value).toBe('Mis quince años')
    expect(form.elements.namedItem('has_mass').checked).toBe(true)
    expect(form.elements.namedItem('mass_location').value).toBe('Parroquia de San José')
    expect(form.elements.namedItem('mass_time').value).toBe('18:00')
    form.elements.namedItem('celebrant_name').value = 'Mariana'
    form.elements.namedItem('event_name').value = 'XV de Mariana'
    form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
    await vi.waitFor(() => expect(services.updateEvent).toHaveBeenCalledOnce())
    expect(services.updateEvent).toHaveBeenCalledWith(event.id, expect.objectContaining({
      celebrant_name: 'Mariana',
      event_name: 'XV de Mariana',
      has_mass: true,
      mass_location: 'Parroquia de San José',
      mass_time: '18:00',
    }))
    expect(navigation.navigate).toHaveBeenCalledWith(`/admin/eventos/${event.id}`)
  })
})
