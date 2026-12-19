export function renderInvitationOpener(container, { onOpen, onOpened } = {}) {
  const opener = container.ownerDocument.createElement('div')
  opener.className = 'invitation-opener'
  const button = container.ownerDocument.createElement('button')
  button.type = 'button'
  button.className = 'invitation-opener-button'
  button.setAttribute('aria-label', 'Toca para abrir tu invitación')
  const stage = container.ownerDocument.createElement('span')
  stage.className = 'envelope-stage'
  stage.innerHTML = `<span class="envelope-shadow"></span><span class="invitation-envelope"><span class="envelope-letter"><span class="envelope-letter-mark">Q</span></span><span class="envelope-back"></span><span class="envelope-pocket"></span><span class="envelope-flap"><svg class="envelope-filigree" viewBox="0 0 300 140" aria-hidden="true"><path d="M18 25c19-13 35 2 24 17-8 10-25 1-17-10 8-10 24 2 12 19-8 11-21 13-31 8M47 51c18-20 44-6 32 13-7 12-25 8-22-5 3-12 21-13 29 1 8 15-1 29-16 35M77 91c8-27 41-28 42-5 1 16-20 25-29 12-8-12 5-27 19-20 14 7 15 26 1 40M282 25c-19-13-35 2-24 17 8 10 25 1 17-10-8-10-24 2-12 19 8 11 21 13 31 8M253 51c-18-20-44-6-32 13 7 12 25 8 22-5-3-12-21-13-29 1-8 15 1 29 16 35M223 91c-8-27-41-28-42-5-1 16 20 25 29 12 8-12-5-27-19-20-14 7-15 26-1 40M111 111c15-8 24-19 29-35M189 111c-15-8-24-19-29-35"/><path class="envelope-filigree-center" d="M150 83c-18-15-15-31 0-48 15 17 18 33 0 48Zm0-33c-10 6-14 16-13 28m13-28c10 6 14 16 13 28M133 92c-12 3-19 12-21 25m55-25c12 3 19 12 21 25"/></svg></span><span class="envelope-seal"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 13c-6-7-13 1-7 6-7 1-5 10 2 8 1 7 10 5 9-2 7 3 10-6 4-9 5-6-4-12-8-3Z"/><circle cx="20" cy="20" r="3"/><path d="M20 24v10m0-5-6-4m6 6 6-5"/></svg></span></span>`
  const message = container.ownerDocument.createElement('span')
  message.className = 'invitation-opener-message'
  message.textContent = 'Toca para abrir tu invitación'
  const hint = container.ownerDocument.createElement('span')
  hint.className = 'invitation-opener-hint'
  hint.textContent = 'Una celebración especial te espera'
  button.append(stage, message, hint)
  opener.append(button)

  button.addEventListener('click', () => {
    if (opener.classList.contains('is-opening')) return
    button.disabled = true
    onOpen?.()
    opener.classList.add('is-opening')
    container.ownerDocument.defaultView.setTimeout(() => {
      onOpened?.()
      opener.remove()
    }, 1450)
  })

  container.append(opener)
  return opener
}
