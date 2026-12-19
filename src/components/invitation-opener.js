export function renderInvitationOpener(container, { onOpen, onOpened } = {}) {
  const opener = container.ownerDocument.createElement('div')
  opener.className = 'invitation-opener'
  const button = container.ownerDocument.createElement('button')
  button.type = 'button'
  button.className = 'invitation-opener-button'
  button.setAttribute('aria-label', 'Toca para abrir tu invitación')
  const stage = container.ownerDocument.createElement('span')
  stage.className = 'envelope-stage'
  stage.innerHTML = `<span class="envelope-shadow"></span><span class="invitation-envelope"><span class="envelope-letter"><span class="envelope-letter-mark">Q</span></span><span class="envelope-back"></span><span class="envelope-pocket"></span><span class="envelope-flap"></span><span class="envelope-seal">♥</span></span>`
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
