import { createEvent, getEvent, listEvents, updateEvent } from '../services/events.js'
import { DEFAULT_INVITATION_MESSAGE, DEFAULT_THEME } from '../config.js'
import { requiredText, optionalText } from '../utils/validators.js'
import { navigate } from '../router.js'
import { showToast } from '../components/toast.js'

export async function eventsPage() {
  const section = document.createElement('section')
  section.innerHTML = `<div class="page-heading"><div><p class="kicker">Eventos</p><h1>Momentos por celebrar</h1><p>Configura, comparte y consulta cada evento.</p></div><a class="button-primary" href="/admin/eventos/nuevo" data-link>Crear evento</a></div>`
  const grid = document.createElement('div'); grid.className = 'mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3'; section.append(grid)
  const events = await listEvents()
  if (!events.length) { const empty = document.createElement('p'); empty.className = 'empty-state'; empty.textContent = 'Todavía no hay eventos. Crea el primero para comenzar.'; grid.append(empty); return section }
  events.forEach((event) => {
    const article = document.createElement('article'); article.className = 'event-card'
    const date = document.createElement('p'); date.className = 'kicker'; date.textContent = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' }).format(new Date(event.event_date))
    const title = document.createElement('h2'); title.className = 'mt-4 text-2xl font-bold'; title.textContent = event.event_name
    const celebrant = document.createElement('p'); celebrant.className = 'mt-2 text-slate-500'; celebrant.textContent = `Para ${event.celebrant_name}`
    const address = document.createElement('p'); address.className = 'mt-6 line-clamp-2 text-sm'; address.textContent = event.event_address
    const actions = document.createElement('div'); actions.className = 'mt-6 flex flex-wrap gap-3'
    const link = document.createElement('a'); link.className = 'button-secondary'; link.href = `/admin/eventos/${event.id}`; link.dataset.link = ''; link.textContent = 'Administrar'
    const edit = document.createElement('a'); edit.className = 'button-primary'; edit.href = `/admin/eventos/${event.id}/editar`; edit.dataset.link = ''; edit.textContent = 'Editar'
    actions.append(link, edit); article.append(date, title, celebrant, address, actions); grid.append(article)
  })
  return section
}

function localDateTimeValue(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - (date.getTimezoneOffset() * 60_000)).toISOString().slice(0, 16)
}

function eventFormPage(currentEvent = null) {
  const editing = Boolean(currentEvent)
  const section = document.createElement('section')
  section.innerHTML = `<div class="page-heading"><div><p class="kicker">${editing ? 'Editar evento' : 'Nuevo evento'}</p><h1>${editing ? 'Corrige los detalles de la celebración' : 'Diseña una nueva celebración'}</h1><p>${editing ? 'Los cambios se reflejarán en la invitación y la administración del evento.' : 'Los detalles podrán editarse después.'}</p></div></div>
  <form class="card mt-8 grid gap-5 lg:grid-cols-2" novalidate>
    <label class="field">Nombre del festejado<input name="celebrant_name" required maxlength="120"></label>
    <label class="field">Nombre del evento<input name="event_name" required maxlength="160"></label>
    <label class="field">Fecha y hora<input name="event_date" type="datetime-local" required></label>
    <label class="field">Dirección<input name="event_address" required maxlength="300"></label>
    <fieldset class="event-option lg:col-span-2" data-mass-fields><label class="media-toggle"><input name="has_mass" type="checkbox"> Agregar información de misa</label><div class="grid gap-5 sm:grid-cols-2" data-mass-details hidden><label class="field">Lugar de la misa<input name="mass_location" maxlength="300" placeholder="Ej. Parroquia de San José"></label><label class="field">Hora de la misa<input name="mass_time" type="time"></label></div></fieldset>
    <label class="field lg:col-span-2">Código de vestimenta<input name="dress_code" maxlength="120" placeholder="Ej. Formal, coctel o tonos claros"></label>
    <label class="field lg:col-span-2">Descripción<textarea name="event_description" rows="3" maxlength="1000"></textarea></label>
    <label class="field lg:col-span-2">Mensaje de invitación<textarea name="invitation_message" rows="5" maxlength="1500"></textarea></label>
    <div class="lg:col-span-2 flex justify-end gap-3"><a class="button-secondary" href="${editing ? `/admin/eventos/${currentEvent.id}` : '/admin/eventos'}" data-link>Cancelar</a><button class="button-primary" type="submit">${editing ? 'Guardar cambios' : 'Crear evento'}</button></div>
    <p class="form-error lg:col-span-2" role="alert"></p>
  </form>`
  const form = section.querySelector('form')
  const field = (name) => form.elements.namedItem(name)
  field('celebrant_name').value = currentEvent?.celebrant_name || ''
  field('event_name').value = currentEvent?.event_name || ''
  field('event_date').value = currentEvent ? localDateTimeValue(currentEvent.event_date) : ''
  field('event_address').value = currentEvent?.event_address || ''
  field('has_mass').checked = currentEvent?.has_mass === true
  field('mass_location').value = currentEvent?.mass_location || ''
  field('mass_time').value = String(currentEvent?.mass_time || '').slice(0, 5)
  field('dress_code').value = currentEvent?.dress_code || ''
  field('event_description').value = currentEvent?.event_description || ''
  field('invitation_message').value = currentEvent?.invitation_message || DEFAULT_INVITATION_MESSAGE
  const syncMassFields = () => {
    const enabled = field('has_mass').checked
    form.querySelector('[data-mass-details]').hidden = !enabled
    ;['mass_location', 'mass_time'].forEach((name) => { field(name).disabled = !enabled; field(name).required = enabled })
  }
  field('has_mass').addEventListener('change', syncMassFields)
  syncMassFields()
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); const button = form.querySelector('[type="submit"]'); button.disabled = true
    try {
      const data = Object.fromEntries(new FormData(form))
      const eventDate = new Date(data.event_date)
      if (Number.isNaN(eventDate.getTime())) throw new Error('La fecha y hora es obligatoria.')
      const hasMass = field('has_mass').checked
      const massTime = hasMass ? requiredText(data.mass_time, 'La hora de la misa', 8) : null
      if (massTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(massTime)) throw new Error('La hora de la misa no es válida.')
      const payload = {
        celebrant_name: requiredText(data.celebrant_name, 'El festejado', 120), event_name: requiredText(data.event_name, 'El evento', 160),
        event_date: eventDate.toISOString(), event_address: requiredText(data.event_address, 'La dirección', 300),
        event_description: optionalText(data.event_description), dress_code: optionalText(data.dress_code, 120),
        has_mass: hasMass, mass_location: hasMass ? requiredText(data.mass_location, 'El lugar de la misa', 300) : null, mass_time: massTime,
        invitation_message: optionalText(data.invitation_message, 1500) ?? DEFAULT_INVITATION_MESSAGE,
      }
      if (editing) {
        await updateEvent(currentEvent.id, payload)
        showToast('Evento actualizado correctamente.', 'success'); navigate(`/admin/eventos/${currentEvent.id}`)
      } else {
        const created = await createEvent({ ...payload, invitation_theme: DEFAULT_THEME })
        showToast('Evento creado correctamente.', 'success'); navigate(`/admin/eventos/${created.id}`)
      }
    } catch (cause) { form.querySelector('.form-error').textContent = cause.message } finally { button.disabled = false }
  })
  return section
}

export function newEventPage() {
  return eventFormPage()
}

export async function editEventPage(id) {
  return eventFormPage(await getEvent(id))
}

