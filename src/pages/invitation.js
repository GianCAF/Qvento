import { getPublicInvitation } from '../services/guests.js'
import { renderInvitationMessage, invitationVariables } from '../utils/template-engine.js'
import { applyTheme } from '../utils/theme-manager.js'
import { invitationUrl } from '../utils/qr-utils.js'
import { renderQr } from '../components/qr-generator.js'
import { DEFAULT_INVITATION_IMAGE_SECTIONS, DEFAULT_INVITATION_MESSAGE } from '../config.js'
import { renderDropCap } from '../utils/editorial-text.js'
import { renderAnimatedBackground } from '../components/animated-background.js'
import { invitationMediaUrl } from '../services/invitation-media.js'
import { renderQuinceaneraAnimation } from '../components/quinceanera-animation.js'
import { enableInvitationAudio } from '../components/invitation-audio.js'
import { createInvitationBow, renderInvitationOpener } from '../components/invitation-opener.js'

const AUTO_ADVANCE_DELAY = 10_000
const READING_WORDS_PER_MINUTE = 82

function createArrowButton(direction) {
  const gradientId = `scene-arrow-gradient-${direction}`
  const button = document.createElement('button')
  button.type = 'button'
  button.className = `scene-arrow scene-arrow-${direction}`
  button.setAttribute('aria-label', direction === 'previous' ? 'Ver sección anterior' : 'Ver sección siguiente')
  button.innerHTML = `
    <svg viewBox="0 0 180 80" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="0">
          <stop class="arrow-stop-primary-dark" offset="0%" />
          <stop class="arrow-stop-primary" offset="52%" />
          <stop class="arrow-stop-primary-light" offset="100%" />
        </linearGradient>
      </defs>
      <path stroke="url(#${gradientId})" d="M166 41c-31-29-57 27-95 4C52 33 35 28 13 42" />
      <path stroke="url(#${gradientId})" d="m13 42 21-19M13 42l23 16" />
    </svg>`
  return button
}

function getInitials(name) {
  const words = String(name).trim().split(/\s+/).filter(Boolean)
  return `${words[0]?.[0] ?? ''}${words.at(-1)?.[0] ?? ''}`.toUpperCase()
}

function formatClockTime(value) {
  const match = String(value ?? '').match(/^(\d{2}):(\d{2})/)
  if (!match) return String(value ?? '')
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]))
  return new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' }).format(date)
}

function applyEditorialTitle(heading) {
  heading.classList.add('editorial-title')
  const firstLine = document.createElement('span')
  firstLine.textContent = 'Tenemos algo'
  const secondLine = document.createElement('span')
  secondLine.textContent = 'que celebrar'
  heading.replaceChildren(firstLine, secondLine)
}

export async function invitationPage(token) {
  const data = await getPublicInvitation(token)
  if (!data) throw new Error('Esta invitación no existe o ya no está disponible.')

  const main = document.createElement('main')
  main.className = 'invitation-shell is-sealed min-h-screen overflow-hidden'
  main.tabIndex = -1
  const theme = applyTheme(main, data.invitation_theme)
  applyTheme(document.documentElement, theme)
  document.documentElement.classList.add('invitation-page-root')
  document.body.classList.add('invitation-page')

  const track = document.createElement('div')
  track.className = 'scene-track'
  track.hidden = true
  main.append(track)

  const imageUrl = invitationMediaUrl(data.invitation_image_path, 'image')
  const imageSections = new Set(Array.isArray(data.invitation_image_sections) ? data.invitation_image_sections : DEFAULT_INVITATION_IMAGE_SECTIONS)
  let decoration
  if (imageUrl) {
    decoration = document.createElement('img')
    decoration.className = 'invitation-decoration'
    decoration.dataset.position = data.invitation_image_position || 'bottom-right'
    decoration.src = imageUrl
    decoration.alt = ''
    decoration.hidden = true
  }

  const audioUrl = invitationMediaUrl(data.invitation_audio_path, 'audio')
  let audioPlayback
  if (audioUrl) {
    const audio = document.createElement('audio')
    audioPlayback = enableInvitationAudio(audio, main)
    audio.src = audioUrl
    main.append(audio)
    window.setTimeout(audioPlayback.play, 0)
  }

  const scene = (key, eyebrow, title) => {
    const section = document.createElement('section')
    section.className = 'invitation-scene'
    section.dataset.section = key
    const card = document.createElement('div')
    card.className = 'scene-card'
    const bow = createInvitationBow(document)
    const label = document.createElement('p')
    label.className = 'scene-eyebrow'
    label.textContent = eyebrow
    const heading = document.createElement('h1')
    heading.textContent = title
    card.append(bow, label, heading)
    section.append(card)
    renderAnimatedBackground(section, theme.animation_style)
    renderQuinceaneraAnimation(section, theme)
    track.append(section)
    return card
  }

  const welcome = scene('welcome', 'Estás invitado', data.event_name)
  const celebrant = document.createElement('p')
  celebrant.className = 'scene-copy'
  celebrant.textContent = `Acompaña a ${data.celebrant_name} en un día inolvidable.`
  welcome.append(celebrant)

  const message = scene('message', 'Pase personal de honor', 'Tenemos algo que celebrar')
  message.classList.add('message-card')
  message.parentElement.classList.add('message-scene')
  const messageHeading = message.querySelector('h1')
  applyEditorialTitle(messageHeading)
  const monogram = document.createElement('span')
  monogram.className = 'scene-monogram'
  monogram.setAttribute('aria-hidden', 'true')
  monogram.textContent = getInitials(data.celebrant_name)
  const honoree = document.createElement('p')
  honoree.className = 'scene-honoree'
  honoree.textContent = data.guest_name
  const divider = document.createElement('span')
  divider.className = 'scene-divider'
  divider.setAttribute('aria-hidden', 'true')
  message.prepend(monogram)
  messageHeading.before(honoree)
  messageHeading.after(divider)
  const copy = document.createElement('p')
  copy.className = 'scene-copy'
  const messageText = renderInvitationMessage(
    data.invitation_message || DEFAULT_INVITATION_MESSAGE,
    invitationVariables(data, data.guest_name),
  )
  renderDropCap(copy, messageText)
  message.append(copy)
  const wordCount = messageText.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0
  const messageReadingDelay = Math.ceil(wordCount * 60_000 / READING_WORDS_PER_MINUTE)

  const eventDate = new Date(data.event_date)
  const details = scene('details', 'Agenda la fecha', new Intl.DateTimeFormat('es-MX', { dateStyle: 'full' }).format(eventDate))
  if (data.event_description) {
    const description = document.createElement('p')
    description.className = 'mt-4'
    description.textContent = data.event_description
    details.append(description)
  }
  if (data.dress_code && data.show_dress_code !== false) {
    const dressCode = document.createElement('p')
    dressCode.className = 'dress-code'
    const label = document.createElement('strong')
    label.textContent = 'Código de vestimenta:'
    dressCode.append(label, ` ${data.dress_code}`)
    details.append(dressCode)
  }
  if (data.has_mass && data.mass_location && data.mass_time) {
    const mass = document.createElement('div'); mass.className = 'scene-schedule scene-mass'
    const massLabel = document.createElement('strong'); massLabel.textContent = 'Misa'
    const massLocation = document.createElement('span'); massLocation.textContent = data.mass_location
    const massTime = document.createElement('time'); massTime.className = 'scene-schedule-time'; massTime.textContent = formatClockTime(data.mass_time)
    mass.append(massLabel, massLocation, massTime); details.append(mass)
  }
  const reception = document.createElement('div'); reception.className = 'scene-schedule scene-reception'
  const receptionLabel = document.createElement('strong'); receptionLabel.textContent = 'Recepción'
  const receptionLocation = document.createElement('span'); receptionLocation.textContent = data.event_address
  const receptionTime = document.createElement('time'); receptionTime.className = 'scene-schedule-time'; receptionTime.dateTime = eventDate.toISOString(); receptionTime.textContent = new Intl.DateTimeFormat('es-MX', { timeStyle: 'short' }).format(eventDate)
  reception.append(receptionLabel, receptionLocation, receptionTime); details.append(reception)

  const pass = scene('pass', 'Entrada digital', data.guest_name)
  pass.parentElement.classList.add('qr-scene')
  const partySize = Number.isInteger(Number(data.party_size)) ? Number(data.party_size) : 1
  const capacity = document.createElement('p')
  capacity.className = 'pass-capacity'
  capacity.textContent = `Pase válido para ${partySize} ${partySize === 1 ? 'persona' : 'personas'}`
  const canvas = document.createElement('canvas')
  canvas.className = 'qr-canvas'
  const instruction = document.createElement('p')
  instruction.className = 'pass-instruction'
  instruction.textContent = 'Presenta esta imagen en la entrada del salón.'
  pass.append(capacity, canvas, instruction)
  await renderQr(canvas, invitationUrl(token))

  const scenes = [...track.querySelectorAll('.invitation-scene')]
  const previous = createArrowButton('previous')
  const next = createArrowButton('next')
  const navigation = document.createElement('nav')
  navigation.className = 'scene-navigation'
  navigation.hidden = true
  navigation.setAttribute('aria-label', 'Secciones de la invitación')
  const progress = document.createElement('span')
  progress.className = 'scene-progress'
  let current = 0
  let transitioning = false
  let transitionFallback
  let inactivityTimer
  let invitationOpened = false
  let wasConnected = false
  let pageActive = true
  const pageIsHidden = () => document.visibilityState === 'hidden'

  const update = () => {
    track.style.transform = `translateX(-${current * 100}%)`
    previous.hidden = current === 0
    next.hidden = current === scenes.length - 1
    if (decoration) decoration.hidden = main.classList.contains('is-sealed') || !imageSections.has(scenes[current].dataset.section)
    progress.textContent = `${current + 1} / ${scenes.length}`
    window.requestAnimationFrame(() => {
      track.style.height = `${scenes[current].scrollHeight}px`
    })
  }

  const isMessageScene = () => scenes[current].dataset.section === 'message'

  const scheduleAutoAdvance = () => {
    window.clearTimeout(inactivityTimer)
    if (main.isConnected) wasConnected = true
    if (!invitationOpened || transitioning || pageIsHidden() || !pageActive || (wasConnected && !main.isConnected)) return
    inactivityTimer = window.setTimeout(() => {
      if (main.isConnected) wasConnected = true
      if (wasConnected && !main.isConnected) return
      if (transitioning || pageIsHidden() || !pageActive) return
      goTo(current === scenes.length - 1 ? 0 : current + 1)
    }, isMessageScene() ? messageReadingDelay : AUTO_ADVANCE_DELAY)
  }

  const resetInactivity = () => {
    if (!isMessageScene()) scheduleAutoAdvance()
  }

  const finishTransition = () => {
    if (!transitioning) return
    transitioning = false
    window.clearTimeout(transitionFallback)
    main.classList.remove('is-transitioning')
    previous.disabled = false
    next.disabled = false
    update()
    scheduleAutoAdvance()
  }

  const goTo = (target) => {
    if (transitioning || target === current || target < 0 || target >= scenes.length) return
    window.clearTimeout(inactivityTimer)
    transitioning = true
    previous.disabled = true
    next.disabled = true
    main.classList.add('is-transitioning')
    current = target
    update()
    transitionFallback = window.setTimeout(finishTransition, 850)
  }

  previous.addEventListener('click', () => {
    goTo(current - 1)
  })
  next.addEventListener('click', () => {
    goTo(current + 1)
  })
  track.addEventListener('transitionend', (event) => {
    if (event.propertyName === 'transform') finishTransition()
  })
  main.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' && current > 0) previous.click()
    if (event.key === 'ArrowRight' && current < scenes.length - 1) next.click()
  })
  ;['pointerdown', 'touchstart', 'click', 'keydown', 'wheel'].forEach((eventName) => main.addEventListener(eventName, resetInactivity, { passive: true }))
  main.addEventListener('scroll', resetInactivity, { capture: true, passive: true })
  const handleVisibility = () => {
    if (wasConnected && !main.isConnected) {
      window.clearTimeout(inactivityTimer)
      document.removeEventListener('visibilitychange', handleVisibility)
      return
    }
    if (pageIsHidden()) window.clearTimeout(inactivityTimer)
    else scheduleAutoAdvance()
  }
  document.addEventListener('visibilitychange', handleVisibility)
  window.addEventListener('blur', () => { pageActive = false; window.clearTimeout(inactivityTimer) })
  window.addEventListener('focus', () => { pageActive = true; scheduleAutoAdvance() })

  const resizeObserver = new ResizeObserver(update)
  scenes.forEach((item) => resizeObserver.observe(item))
  navigation.append(previous, progress, next)
  main.append(navigation)
  if (decoration) document.body.append(decoration)
  renderInvitationOpener(document.body, {
    initial: data.celebrant_name,
    onOpen: () => audioPlayback?.play(),
    onOpened: () => {
      invitationOpened = true
      track.hidden = false
      navigation.hidden = false
      main.classList.remove('is-sealed')
      update()
      scheduleAutoAdvance()
      main.focus({ preventScroll: true })
    },
  })
  return main
}
