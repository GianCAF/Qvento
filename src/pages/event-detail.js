import { getEvent, updateEvent } from '../services/events.js'
import { createGuest, createGuests, issueInvitation, listGuests, updateGuest } from '../services/guests.js'
import { ANIMATED_BACKGROUND_PRESETS, BACKGROUND_PRESETS, DEFAULT_INVITATION_IMAGE_SECTIONS, DEFAULT_INVITATION_MESSAGE, INVITATION_SECTION_IDS, THEME_FIELDS } from '../config.js'
import { renderInvitationMessage, invitationVariables } from '../utils/template-engine.js'
import { applyTheme, buildBackgroundDesign, sanitizeTheme } from '../utils/theme-manager.js'
import { invitationUrl } from '../utils/qr-utils.js'
import { boundedInteger, requiredText, optionalText } from '../utils/validators.js'
import { parseGuestsCsv } from '../utils/csv.js'
import { renderDropCap } from '../utils/editorial-text.js'
import { renderAnimatedBackground } from '../components/animated-background.js'
import { createModal } from '../components/modal.js'
import { renderQr, downloadQr } from '../components/qr-generator.js'
import { showToast } from '../components/toast.js'
import { invitationMediaUrl, removeInvitationMedia, uploadInvitationMedia, validateInvitationMedia } from '../services/invitation-media.js'
import { removeImageBackground } from '../services/background-removal.js'
import { renderQuinceaneraAnimation } from '../components/quinceanera-animation.js'

function invitationModal(token, guestName) {
  const url = invitationUrl(token)
  const content = document.createElement('div'); content.className = 'grid gap-4 text-center'
  const canvas = document.createElement('canvas'); canvas.className = 'mx-auto rounded-xl bg-white p-2'
  const linkHelp = document.createElement('p'); linkHelp.className = 'text-sm text-slate-500'; linkHelp.textContent = 'Puedes volver a copiar este mismo enlace desde el evento. Cualquier persona con el enlace puede abrir la invitación.'
  const input = document.createElement('input'); input.className = 'input'; input.readOnly = true; input.value = url
  const actions = document.createElement('div'); actions.className = 'flex flex-wrap justify-center gap-2'
  const copy = Object.assign(document.createElement('button'), { className: 'button-secondary', textContent: 'Copiar enlace' })
  const download = Object.assign(document.createElement('button'), { className: 'button-secondary', textContent: 'Descargar PNG' })
  const share = document.createElement('a'); share.className = 'button-primary'; share.target = '_blank'; share.rel = 'noopener'; share.textContent = 'Compartir por WhatsApp'; share.href = `https://wa.me/?text=${encodeURIComponent(`Estas cordialemente invitado a mi fiesta, esta es tu invitación\n${url}`)}`
  copy.addEventListener('click', async () => { await navigator.clipboard.writeText(url); showToast('Enlace copiado.', 'success') })
  download.addEventListener('click', () => downloadQr(canvas, `invitacion-${guestName.replace(/\s+/g, '-').toLowerCase()}.png`))
  actions.append(copy, download, share); content.append(canvas, input, linkHelp, actions); renderQr(canvas, url)
  createModal({ title: `Invitación de ${guestName}`, content, confirmLabel: 'Listo' })
}

function guestRow(guest, refresh) {
  const row = document.createElement('div'); row.className = 'list-row'
  const info = document.createElement('div')
  const name = document.createElement('p'); name.className = 'font-bold'; name.textContent = guest.full_name
  const contact = document.createElement('p'); contact.className = 'text-sm text-slate-500'; contact.textContent = guest.email || guest.phone || 'Sin contacto'
  const capacity = document.createElement('p'); capacity.className = 'text-sm text-slate-500'; capacity.textContent = guest.checked_in_count ? `${guest.checked_in_count} de ${guest.party_size} personas ingresaron` : `Pase para ${guest.party_size} ${guest.party_size === 1 ? 'persona' : 'personas'}`
  info.append(name, contact, capacity)
  const state = document.createElement('span'); state.className = `status status-${guest.is_revoked ? 'revoked' : guest.archived ? 'used' : 'available'}`; state.textContent = guest.is_revoked ? 'Revocado' : guest.archived ? 'Utilizado' : guest.checked_in_count ? 'Ingreso parcial' : 'Disponible'
  const actions = document.createElement('div'); actions.className = 'flex flex-wrap items-center gap-2'
  const edit = Object.assign(document.createElement('button'), { className: 'button-small', textContent: 'Editar' })
  const generate = Object.assign(document.createElement('button'), { className: 'button-small', textContent: 'Generar enlace' })
  const revoke = Object.assign(document.createElement('button'), { className: 'button-small button-danger', textContent: guest.is_revoked ? 'Reactivar' : 'Revocar' })
  generate.addEventListener('click', async () => {
    generate.disabled = true
    try {
      const result = await issueInvitation(guest.id)
      invitationModal(result.token, guest.full_name)
    } catch (cause) {
      showToast(cause.message, 'error')
    } finally {
      generate.disabled = false
    }
  })
  edit.addEventListener('click', () => {
    const form = document.createElement('form'); form.className = 'grid gap-3'
    ;[['full_name', 'Nombre', guest.full_name], ['email', 'Correo', guest.email || ''], ['phone', 'Teléfono', guest.phone || '']].forEach(([key, label, value]) => { const field = document.createElement('label'); field.className = 'field'; field.textContent = label; const input = document.createElement('input'); input.name = key; input.value = value; field.append(input); form.append(field) })
    const capacityField = document.createElement('label'); capacityField.className = 'field'; capacityField.textContent = 'Personas incluidas en el pase'
    const capacityInput = document.createElement('input'); capacityInput.name = 'party_size'; capacityInput.type = 'number'; capacityInput.min = '1'; capacityInput.max = '99'; capacityInput.required = true; capacityInput.value = String(guest.party_size)
    capacityField.append(capacityInput); form.append(capacityField)
    createModal({ title: 'Editar invitado', content: form, confirmLabel: 'Guardar', onConfirm: async () => { const data = Object.fromEntries(new FormData(form)); await updateGuest(guest.id, { full_name: requiredText(data.full_name, 'El nombre', 160), email: optionalText(data.email, 254), phone: optionalText(data.phone, 30), party_size: boundedInteger(data.party_size, 'La cantidad de personas') }); showToast('Invitado actualizado.', 'success'); await refresh() } })
  })
  revoke.addEventListener('click', async () => { try { await updateGuest(guest.id, { is_revoked: !guest.is_revoked }); showToast('Estado actualizado.', 'success'); await refresh() } catch (cause) { showToast(cause.message, 'error') } })
  actions.append(state, edit, generate, revoke); row.append(info, actions); return row
}

function createColorField(key, label, value) {
  const field = document.createElement('label')
  field.className = 'color-field'
  const text = document.createElement('span')
  text.textContent = label
  const input = document.createElement('input')
  input.type = 'color'
  input.name = key
  input.value = value
  field.append(text, input)
  return field
}

function createCharacterColorField(key, label, value) {
  const field = document.createElement('label')
  field.className = 'hex-color-field'
  const title = document.createElement('span')
  title.textContent = label
  const controls = document.createElement('span')
  controls.className = 'hex-color-controls'
  const picker = document.createElement('input')
  picker.type = 'color'
  picker.value = value
  picker.setAttribute('aria-label', `Elegir ${label.toLowerCase()}`)
  const text = document.createElement('input')
  text.type = 'text'
  text.name = key
  text.value = value
  text.maxLength = 7
  text.pattern = '#[0-9A-Fa-f]{6}'
  text.required = true
  text.setAttribute('aria-label', `${label} en hexadecimal`)
  picker.addEventListener('input', () => { text.value = picker.value.toUpperCase() })
  text.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(text.value)) picker.value = text.value })
  controls.append(picker, text)
  field.append(title, controls)
  return field
}

function createBackgroundControls(theme) {
  const details = document.createElement('details')
  details.className = 'background-controls background-panel'
  const summary = document.createElement('summary')
  summary.textContent = 'Fondos neutros'
  const content = document.createElement('div')
  content.className = 'background-panel-content'
  const description = document.createElement('p')
  description.className = 'text-sm text-slate-500'
  description.textContent = 'Diseños estáticos con combinaciones de uno a tres colores.'
  const gallery = document.createElement('div')
  gallery.className = 'background-preset-grid mt-4'

  const cards = BACKGROUND_PRESETS.map((preset) => {
    const card = document.createElement('label')
    card.className = 'background-preset-card'
    const input = document.createElement('input')
    input.type = 'radio'
    input.name = 'background_style'
    input.value = preset.value
    input.checked = preset.value === theme.background_style
    const swatch = document.createElement('span')
    swatch.className = 'background-preset-swatch'
    const name = document.createElement('strong')
    name.textContent = preset.label
    const count = document.createElement('small')
    count.textContent = preset.colors === 1 ? '1 color' : `${preset.colors} colores`
    card.append(input, swatch, name, count)
    gallery.append(card)
    return { preset, swatch }
  })

  const colorGrid = document.createElement('div')
  colorGrid.className = 'mt-4 grid gap-3 sm:grid-cols-3'
  const colorFields = [
    createColorField('background_color_1', 'Color 1', theme.background_color_1),
    createColorField('background_color_2', 'Color 2', theme.background_color_2),
    createColorField('background_color_3', 'Color 3', theme.background_color_3),
  ]
  colorGrid.append(...colorFields)
  const hint = document.createElement('p')
  hint.className = 'mt-3 text-xs font-semibold text-violet'

  const sync = () => {
    const selected = BACKGROUND_PRESETS.find(({ value }) => details.querySelector(`[name="background_style"][value="${value}"]`)?.checked) ?? BACKGROUND_PRESETS[1]
    colorFields.forEach((field, index) => { field.hidden = index >= selected.colors })
    hint.textContent = selected.colors === 1
      ? 'Este diseño utiliza un color.'
      : `Este diseño combina ${selected.colors} colores.`
    const current = sanitizeTheme({
      ...theme,
      background_color_1: colorFields[0].querySelector('input').value,
      background_color_2: colorFields[1].querySelector('input').value,
      background_color_3: colorFields[2].querySelector('input').value,
    })
    cards.forEach(({ preset, swatch }) => {
      swatch.style.backgroundColor = current.background_color_1
      swatch.style.backgroundImage = buildBackgroundDesign({ ...current, background_style: preset.value })
    })
  }

  details.addEventListener('input', sync)
  content.append(description, gallery, colorGrid, hint)
  details.append(summary, content)
  sync()
  return { element: details, sync }
}

function createAnimatedBackgroundControls(theme) {
  const details = document.createElement('details')
  details.className = 'background-controls background-panel animated-background-panel'
  const summary = document.createElement('summary')
  summary.textContent = 'Fondos con animación'
  const content = document.createElement('div')
  content.className = 'background-panel-content'
  const description = document.createElement('p')
  description.className = 'text-sm text-slate-500'
  description.textContent = 'Efectos decorativos ligeros que respetan la preferencia de movimiento del dispositivo.'
  const gallery = document.createElement('div')
  gallery.className = 'background-preset-grid mt-4'

  const cards = ANIMATED_BACKGROUND_PRESETS.map((preset) => {
    const card = document.createElement('label')
    card.className = 'background-preset-card animated-preset-card'
    const input = document.createElement('input')
    input.type = 'radio'
    input.name = 'animation_style'
    input.value = preset.value
    input.checked = preset.value === theme.animation_style
    const swatch = document.createElement('span')
    swatch.className = `background-preset-swatch animated-preset-swatch animated-swatch-${preset.value}`
    const name = document.createElement('strong')
    name.textContent = preset.label
    const count = document.createElement('small')
    count.textContent = preset.colors ? `${preset.colors} color${preset.colors > 1 ? 'es' : ''} de efecto` : 'Usar fondo neutro'
    card.append(input, swatch, name, count)
    gallery.append(card)
    return { preset, swatch }
  })

  const colorGrid = document.createElement('div')
  colorGrid.className = 'mt-4 grid gap-3 sm:grid-cols-3'
  const backgroundField = createColorField('animation_background_color', 'Color de fondo', theme.animation_background_color)
  const firstColorField = createColorField('animation_color_1', 'Color del efecto', theme.animation_color_1)
  const secondColorField = createColorField('animation_color_2', 'Segundo color', theme.animation_color_2)
  const colorFields = [backgroundField, firstColorField, secondColorField]
  colorGrid.append(...colorFields)
  const hint = document.createElement('p')
  hint.className = 'mt-3 text-xs font-semibold text-violet'

  const sync = () => {
    const selected = ANIMATED_BACKGROUND_PRESETS.find(({ value }) => details.querySelector(`[name="animation_style"][value="${value}"]`)?.checked) ?? ANIMATED_BACKGROUND_PRESETS[0]
    backgroundField.hidden = selected.value === 'none'
    firstColorField.hidden = selected.colors === 0
    secondColorField.hidden = selected.colors < 2
    firstColorField.querySelector('span').textContent = selected.value === 'petals'
      ? 'Color de pétalos'
      : selected.value === 'stars' ? 'Color de estrellas' : selected.value === 'bloom' ? 'Color de flores' : 'Color del efecto 1'
    secondColorField.querySelector('span').textContent = 'Color del efecto 2'
    hint.textContent = selected.value === 'none'
      ? 'La invitación utilizará el fondo neutro seleccionado.'
      : `${selected.label} se aplicará sobre el color de fondo elegido.`
    cards.forEach(({ preset, swatch }) => {
      swatch.style.setProperty('--swatch-background', backgroundField.querySelector('input').value)
      swatch.style.setProperty('--swatch-color-1', firstColorField.querySelector('input').value)
      swatch.style.setProperty('--swatch-color-2', secondColorField.querySelector('input').value)
      swatch.dataset.effect = preset.value
    })
  }

  details.addEventListener('input', sync)
  content.append(description, gallery, colorGrid, hint)
  details.append(summary, content)
  sync()
  return { element: details, sync }
}

export async function eventDetailPage(id) {
  const event = await getEvent(id)
  const section = document.createElement('section')
  const heading = document.createElement('div'); heading.className = 'page-heading'
  const titleBox = document.createElement('div'); const kicker = document.createElement('p'); kicker.className = 'kicker'; kicker.textContent = 'Administrar evento'
  const title = document.createElement('h1'); title.textContent = event.event_name
  const sub = document.createElement('p'); sub.textContent = `${new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(event.event_date))} · ${event.event_address}`
  const openPreview = Object.assign(document.createElement('button'), { type: 'button', className: 'button-primary', textContent: 'Previsualizar invitación' })
  titleBox.append(kicker, title, sub); heading.append(titleBox, openPreview); section.append(heading)

  const layout = document.createElement('div'); layout.className = 'mt-8 grid gap-6 xl:grid-cols-[1.1fr_.9fr]'; section.append(layout)
  const guestsCard = document.createElement('article'); guestsCard.className = 'card'
  guestsCard.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-2xl font-bold">Invitados</h2><p class="text-sm text-slate-500">Emite enlaces individuales y controla su estado.</p></div><label class="button-secondary cursor-pointer">Importar CSV<input class="sr-only" type="file" accept=".csv,text/csv" data-csv></label></div>
    <form class="mt-6 grid gap-3 sm:grid-cols-2" data-guest-form><label class="field">Nombre<input name="full_name" required maxlength="160"></label><label class="field">Correo<input name="email" type="email"></label><label class="field">Teléfono<input name="phone" type="tel"></label><label class="field">Personas incluidas en el pase<input name="party_size" type="number" min="1" max="99" value="1" required></label><div class="flex items-end"><button class="button-primary w-full" type="submit">Agregar invitado</button></div><p class="form-error sm:col-span-2"></p></form>
    <div class="guest-list-toolbar mt-7"><label class="field guest-search">Buscar por nombre o apellido<input type="search" data-guest-search placeholder="Ej. Ana Pérez" autocomplete="off"></label><label class="field">Orden<select data-guest-sort><option value="asc">A–Z</option><option value="desc">Z–A</option></select></label><label class="field">Mostrar<select data-guest-size><option value="10">10</option><option value="25">25</option></select></label></div>`
  const list = document.createElement('div'); list.className = 'mt-6 grid gap-3'; guestsCard.append(list)
  const pagination = document.createElement('div'); pagination.className = 'guest-pagination mt-4'
  const summary = document.createElement('p'); summary.className = 'text-sm text-slate-500'
  const pageActions = document.createElement('div'); pageActions.className = 'flex gap-2'
  const previousPage = Object.assign(document.createElement('button'), { type: 'button', className: 'button-small', textContent: 'Anterior' })
  const nextPage = Object.assign(document.createElement('button'), { type: 'button', className: 'button-small', textContent: 'Siguiente' })
  pageActions.append(previousPage, nextPage); pagination.append(summary, pageActions); guestsCard.append(pagination)
  const guestState = { search: '', sort: 'asc', page: 1, pageSize: 10 }
  const refreshGuests = async () => {
    list.setAttribute('aria-busy', 'true')
    const result = await listGuests(id, guestState)
    const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize))
    if (guestState.page > totalPages) { guestState.page = totalPages; return refreshGuests() }
    list.replaceChildren()
    if (!result.guests.length) {
      const empty = document.createElement('p'); empty.className = 'empty-state'; empty.textContent = guestState.search ? 'No encontramos invitados con ese nombre o apellido.' : 'Aún no hay invitados.'; list.append(empty)
    } else result.guests.forEach((guest) => list.append(guestRow(guest, refreshGuests)))
    const first = result.total ? ((guestState.page - 1) * result.pageSize) + 1 : 0
    const last = Math.min(guestState.page * result.pageSize, result.total)
    summary.textContent = `${first}–${last} de ${result.total} invitados`
    previousPage.disabled = guestState.page === 1
    nextPage.disabled = guestState.page >= totalPages
    list.removeAttribute('aria-busy')
  }
  let searchTimer
  guestsCard.querySelector('[data-guest-search]').addEventListener('input', (inputEvent) => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(async () => { guestState.search = inputEvent.target.value.trim(); guestState.page = 1; await refreshGuests() }, 250)
  })
  guestsCard.querySelector('[data-guest-sort]').addEventListener('change', async (changeEvent) => { guestState.sort = changeEvent.target.value; guestState.page = 1; await refreshGuests() })
  guestsCard.querySelector('[data-guest-size]').addEventListener('change', async (changeEvent) => { guestState.pageSize = Number(changeEvent.target.value); guestState.page = 1; await refreshGuests() })
  previousPage.addEventListener('click', async () => { guestState.page -= 1; await refreshGuests() })
  nextPage.addEventListener('click', async () => { guestState.page += 1; await refreshGuests() })
  guestsCard.querySelector('form').addEventListener('submit', async (submitEvent) => {
    submitEvent.preventDefault(); const form = submitEvent.currentTarget
    try { const data = Object.fromEntries(new FormData(form)); await createGuest({ event_id: id, full_name: requiredText(data.full_name, 'El nombre', 160), email: optionalText(data.email, 254), phone: optionalText(data.phone, 30), party_size: boundedInteger(data.party_size, 'La cantidad de personas') }); form.reset(); form.party_size.value = '1'; guestState.page = 1; showToast('Invitado agregado.', 'success'); await refreshGuests() } catch (cause) { form.querySelector('.form-error').textContent = cause.message }
  })
  guestsCard.querySelector('[data-csv]').addEventListener('change', async (changeEvent) => { const file = changeEvent.target.files[0]; if (!file) return; try { const rows = parseGuestsCsv(await file.text()).map((guest) => ({ ...guest, event_id: id })); if (rows.length > 500) throw new Error('Importa como máximo 500 invitados por archivo.'); await createGuests(rows); guestState.page = 1; showToast(`${rows.length} invitados importados.`, 'success'); await refreshGuests() } catch (cause) { showToast(cause.message, 'error') } finally { changeEvent.target.value = '' } })
  await refreshGuests()

  const designCard = document.createElement('article'); designCard.className = 'card'
  designCard.innerHTML = `<h2 class="text-2xl font-bold">Personalizar invitación</h2><p class="text-sm text-slate-500">Los cambios se muestran antes de guardarlos.</p><form class="mt-6 grid gap-5" data-theme-form><label class="field">Código de vestimenta<input name="dress_code" maxlength="120" placeholder="Ej. Formal, coctel o tonos claros"></label><label class="field">Mensaje<textarea name="invitation_message" rows="5" maxlength="1500"></textarea></label><button type="button" class="justify-self-start text-sm font-bold text-violet" data-restore>Restaurar mensaje predeterminado</button><fieldset class="media-fields"><legend>Imagen decorativa</legend><label class="field">Archivo (JPG, PNG, WebP o GIF; máximo 5 MB)<input name="invitation_image" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label><p class="media-current" data-current-image></p><p class="media-processing" data-image-processing role="status" hidden></p><label class="field">Posición<select name="invitation_image_position"><option value="top-left">Arriba a la izquierda</option><option value="top-right">Arriba a la derecha</option><option value="center">Al centro</option><option value="bottom-left">Abajo a la izquierda</option><option value="bottom-right">Abajo a la derecha</option></select></label><label class="media-remove"><input name="remove_invitation_image" type="checkbox"> Quitar la imagen actual</label><p class="text-xs text-slate-500">El fondo se elimina localmente con IA antes de subir la imagen. La primera vez se descargará el modelo.</p></fieldset><fieldset class="media-fields" data-character-controls><legend>Animaciones en invitación</legend><label class="field">Animación<select name="character_animation"><option value="none">Sin animación</option><option value="quinceanera">Quinceañera bailando</option></select></label><div class="character-color-grid" data-character-colors></div><p class="text-xs text-slate-500">La figura baila detrás del contenido para mantener el texto legible.</p></fieldset><fieldset class="media-fields"><legend>Canción de fondo</legend><label class="field">Archivo (MP3, M4A, OGG o WAV; máximo 15 MB)<input name="invitation_audio" type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav"></label><p class="media-current" data-current-audio></p><label class="media-remove"><input name="remove_invitation_audio" type="checkbox"> Quitar la canción actual</label><p class="text-xs text-slate-500">La canción se reproduce en bucle. Algunos navegadores la iniciarán con la primera interacción del invitado.</p></fieldset><div class="grid grid-cols-2 gap-3" data-colors></div><button class="button-primary" type="submit">Guardar invitación</button></form>`
  const themeForm = designCard.querySelector('form'); themeForm.invitation_message.value = event.invitation_message || DEFAULT_INVITATION_MESSAGE; themeForm.dress_code.value = event.dress_code || ''
  themeForm.invitation_image_position.value = event.invitation_image_position || 'bottom-right'
  const visibilityFields = document.createElement('fieldset'); visibilityFields.className = 'media-fields'
  const visibilityLegend = document.createElement('legend'); visibilityLegend.textContent = 'Visibilidad en invitación'
  const imageSectionsLabel = document.createElement('p'); imageSectionsLabel.className = 'text-xs font-bold text-slate-600'; imageSectionsLabel.textContent = 'Mostrar imagen decorativa en:'
  const imageSectionGrid = document.createElement('div'); imageSectionGrid.className = 'invitation-section-options'
  const sectionLabels = { welcome: 'Sección 1 · Portada', message: 'Sección 2 · Mensaje', details: 'Sección 3 · Detalles', pass: 'Sección 4 · Código QR' }
  const savedImageSections = Array.isArray(event.invitation_image_sections) ? event.invitation_image_sections : DEFAULT_INVITATION_IMAGE_SECTIONS
  const imageSectionInputs = INVITATION_SECTION_IDS.map((sectionId) => {
    const label = document.createElement('label'); label.className = 'media-toggle'
    const input = document.createElement('input'); input.type = 'checkbox'; input.name = 'invitation_image_sections'; input.value = sectionId; input.checked = savedImageSections.includes(sectionId)
    label.append(input, sectionLabels[sectionId]); imageSectionGrid.append(label)
    return input
  })
  const showDressCode = document.createElement('input'); showDressCode.type = 'checkbox'; showDressCode.name = 'show_dress_code'; showDressCode.checked = event.show_dress_code !== false
  const dressCodeToggle = document.createElement('label'); dressCodeToggle.className = 'media-toggle visibility-dress-code'; dressCodeToggle.append(showDressCode, 'Mostrar código de vestimenta')
  visibilityFields.append(visibilityLegend, imageSectionsLabel, imageSectionGrid, dressCodeToggle)
  designCard.querySelector('fieldset.media-fields').after(visibilityFields)
  const selectedImageSections = () => imageSectionInputs.filter((input) => input.checked).map((input) => input.value)
  const currentImage = themeForm.querySelector('[data-current-image]')
  const currentAudio = themeForm.querySelector('[data-current-audio]')
  const updateMediaStatus = () => {
    currentImage.textContent = event.invitation_image_path ? 'Hay una imagen guardada. Selecciona otra para reemplazarla.' : 'No hay una imagen guardada.'
    currentAudio.textContent = event.invitation_audio_path ? 'Hay una canción guardada. Selecciona otra para reemplazarla.' : 'No hay una canción guardada.'
    themeForm.remove_invitation_image.closest('label').hidden = !event.invitation_image_path
    themeForm.remove_invitation_audio.closest('label').hidden = !event.invitation_audio_path
  }
  updateMediaStatus()
  const colors = designCard.querySelector('[data-colors]'); const theme = sanitizeTheme(event.invitation_theme)
  themeForm.character_animation.value = theme.character_animation
  const characterColors = themeForm.querySelector('[data-character-colors]')
  ;[
    ['quinceanera_dress_color', 'Color del vestido'],
    ['quinceanera_skin_color', 'Tono de piel'],
    ['quinceanera_hair_color', 'Color del cabello'],
    ['quinceanera_crown_color', 'Color de la corona'],
  ].forEach(([key, label]) => characterColors.append(createCharacterColorField(key, label, theme[key])))
  const syncCharacterControls = () => { characterColors.hidden = themeForm.character_animation.value !== 'quinceanera' }
  themeForm.character_animation.addEventListener('change', syncCharacterControls)
  syncCharacterControls()
  THEME_FIELDS.forEach(([key, label]) => colors.append(createColorField(key, label, theme[key])))
  const backgroundControls = createBackgroundControls(theme)
  const animatedBackgroundControls = createAnimatedBackgroundControls(theme)
  colors.before(backgroundControls.element, animatedBackgroundControls.element)
  backgroundControls.element.addEventListener('change', (changeEvent) => {
    if (changeEvent.target.name !== 'background_style') return
    const none = animatedBackgroundControls.element.querySelector('[name="animation_style"][value="none"]')
    none.checked = true
    none.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const preview = document.createElement('div'); preview.className = 'invitation-shell invitation-preview'
  const previewScene = document.createElement('div'); previewScene.className = 'invitation-preview-scene'
  const previewCard = document.createElement('div'); previewCard.className = 'invitation-preview-card message-card'
  const previewEyebrow = document.createElement('p'); previewEyebrow.className = 'scene-eyebrow'; previewEyebrow.textContent = 'Pase personal de honor'
  const previewHonoree = document.createElement('p'); previewHonoree.className = 'scene-honoree'; previewHonoree.textContent = 'Invitado'
  const previewTitle = document.createElement('h3'); previewTitle.className = 'editorial-title'
  const previewTitleTop = document.createElement('span'); previewTitleTop.textContent = 'Tenemos algo'
  const previewTitleBottom = document.createElement('span'); previewTitleBottom.textContent = 'que celebrar'
  previewTitle.append(previewTitleTop, previewTitleBottom)
  const previewDivider = document.createElement('span'); previewDivider.className = 'scene-divider'; previewDivider.setAttribute('aria-hidden', 'true')
  const previewCopy = document.createElement('p'); previewCopy.className = 'preview-copy'
  const previewDecoration = document.createElement('img'); previewDecoration.className = 'invitation-decoration'; previewDecoration.alt = ''
  previewCard.append(previewEyebrow, previewHonoree, previewTitle, previewDivider, previewCopy); previewScene.append(previewCard); preview.append(previewScene)
  preview.append(previewDecoration)
  let localPreviewImageUrl
  let processedImageFile
  let imageProcessing = false
  let imageProcessingRun = 0
  const processingStatus = themeForm.querySelector('[data-image-processing]')
  const updatePreview = () => {
    backgroundControls.sync()
    animatedBackgroundControls.sync()
    const safeTheme = applyTheme(preview, Object.fromEntries(new FormData(themeForm)))
    renderAnimatedBackground(preview, safeTheme.animation_style)
    renderQuinceaneraAnimation(previewScene, safeTheme)
    renderDropCap(previewCopy, renderInvitationMessage(themeForm.invitation_message.value, invitationVariables(event, 'Invitado')))
    const selectedImage = processedImageFile
    const imageUrl = selectedImage ? localPreviewImageUrl : invitationMediaUrl(event.invitation_image_path, 'image')
    previewDecoration.src = imageUrl || ''
    previewDecoration.hidden = !imageUrl || themeForm.remove_invitation_image.checked || !selectedImageSections().includes('message')
    previewDecoration.dataset.position = themeForm.invitation_image_position.value
  }
  themeForm.invitation_image.addEventListener('change', async () => {
    const run = ++imageProcessingRun
    const file = themeForm.invitation_image.files[0]
    if (localPreviewImageUrl) URL.revokeObjectURL(localPreviewImageUrl)
    localPreviewImageUrl = null
    processedImageFile = null
    processingStatus.hidden = true
    if (!file) { updatePreview(); return }
    try {
      validateInvitationMedia(file, 'image')
      imageProcessing = true
      processingStatus.hidden = false
      processingStatus.textContent = 'Preparando el modelo para quitar el fondo…'
      const result = await removeImageBackground(file, ({ current, total }) => {
        if (run !== imageProcessingRun || !total) return
        processingStatus.textContent = `Quitando el fondo… ${Math.min(100, Math.round((current / total) * 100))}%`
      })
      if (run !== imageProcessingRun) return
      validateInvitationMedia(result, 'image')
      processedImageFile = result
      localPreviewImageUrl = URL.createObjectURL(result)
      processingStatus.textContent = 'Fondo eliminado. La vista previa ya muestra el resultado.'
    } catch (cause) {
      if (run !== imageProcessingRun) return
      themeForm.invitation_image.value = ''
      processingStatus.textContent = 'No fue posible quitar el fondo. Selecciona otra imagen o inténtalo de nuevo.'
      showToast(cause.message, 'error')
    } finally {
      if (run === imageProcessingRun) imageProcessing = false
    }
    updatePreview()
  })
  themeForm.invitation_audio.addEventListener('change', () => {
    const file = themeForm.invitation_audio.files[0]
    if (!file) return
    try { validateInvitationMedia(file, 'audio') } catch (cause) { themeForm.invitation_audio.value = ''; showToast(cause.message, 'error') }
  })
  themeForm.addEventListener('input', updatePreview); designCard.querySelector('[data-restore]').addEventListener('click', () => { themeForm.invitation_message.value = DEFAULT_INVITATION_MESSAGE; updatePreview() })
  openPreview.addEventListener('click', () => {
    updatePreview()
    createModal({ title: 'Previsualización de la invitación', content: preview, confirmLabel: 'Cerrar', dialogClass: 'preview-modal' })
  })
  themeForm.addEventListener('submit', async (submitEvent) => {
    submitEvent.preventDefault()
    const button = themeForm.querySelector('[type="submit"]')
    const data = Object.fromEntries(new FormData(themeForm))
    const imageFile = processedImageFile
    const audioFile = themeForm.invitation_audio.files[0]
    const uploaded = []
    button.disabled = true
    try {
      if (imageProcessing) throw new Error('Espera a que termine la eliminación del fondo.')
      if (themeForm.invitation_image.files[0] && !imageFile) throw new Error('La imagen todavía no está lista para guardarse.')
      const invitation_message = optionalText(data.invitation_message, 1500)
      const dress_code = optionalText(data.dress_code, 120)
      const invitation_image_sections = selectedImageSections()
      let imagePath = data.remove_invitation_image ? null : event.invitation_image_path
      let audioPath = data.remove_invitation_audio ? null : event.invitation_audio_path
      if (imageFile) { imagePath = await uploadInvitationMedia(id, imageFile, 'image'); uploaded.push([imagePath, 'image']) }
      if (audioFile) { audioPath = await uploadInvitationMedia(id, audioFile, 'audio'); uploaded.push([audioPath, 'audio']) }
      delete data.invitation_message
      delete data.dress_code
      delete data.invitation_image_sections
      delete data.show_dress_code
      const previousImagePath = event.invitation_image_path
      const previousAudioPath = event.invitation_audio_path
      await updateEvent(id, {
        invitation_message,
        dress_code,
        show_dress_code: showDressCode.checked,
        invitation_theme: sanitizeTheme(data),
        invitation_image_path: imagePath,
        invitation_audio_path: audioPath,
        invitation_image_position: data.invitation_image_position,
        invitation_image_sections,
      })
      event.invitation_image_path = imagePath
      event.invitation_audio_path = audioPath
      event.invitation_image_position = data.invitation_image_position
      event.invitation_image_sections = invitation_image_sections
      event.show_dress_code = showDressCode.checked
      const obsolete = []
      if (previousImagePath && previousImagePath !== imagePath) obsolete.push(removeInvitationMedia(previousImagePath, 'image'))
      if (previousAudioPath && previousAudioPath !== audioPath) obsolete.push(removeInvitationMedia(previousAudioPath, 'audio'))
      await Promise.allSettled(obsolete)
      themeForm.invitation_image.value = ''
      processedImageFile = null
      themeForm.invitation_audio.value = ''
      themeForm.remove_invitation_image.checked = false
      themeForm.remove_invitation_audio.checked = false
      processingStatus.hidden = true
      if (localPreviewImageUrl) URL.revokeObjectURL(localPreviewImageUrl)
      localPreviewImageUrl = null
      updateMediaStatus()
      updatePreview()
      showToast('Invitación guardada.', 'success')
    } catch (cause) {
      await Promise.allSettled(uploaded.map(([path, kind]) => removeInvitationMedia(path, kind)))
      showToast(cause.message, 'error')
    } finally { button.disabled = false }
  })
  updatePreview(); layout.append(guestsCard, designCard); return section
}

