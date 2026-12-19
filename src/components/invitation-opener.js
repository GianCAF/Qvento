export function renderInvitationOpener(container, { initial = 'Q', onOpen, onOpened } = {}) {
  const opener = container.ownerDocument.createElement('div')
  opener.className = 'invitation-opener'
  const button = container.ownerDocument.createElement('button')
  button.type = 'button'
  button.className = 'invitation-opener-button'
  button.setAttribute('aria-label', 'Toca para abrir tu invitación')
  const stage = container.ownerDocument.createElement('span')
  stage.className = 'envelope-stage'
  stage.innerHTML = `<span class="envelope-shadow"></span><span class="invitation-envelope"><span class="envelope-letter"><span class="envelope-letter-mark">Q</span></span><span class="envelope-back"></span><span class="envelope-pocket"></span><svg class="envelope-fold-lines" viewBox="0 0 300 170" preserveAspectRatio="none" aria-hidden="true"><path d="M2 3 150 92 298 3M2 167 104 79M298 167 196 79"/><path class="envelope-fold-line-secondary" d="M2 13 150 102 298 13M14 167 109 86M286 167 191 86"/></svg><span class="envelope-flap"><svg class="envelope-filigree" viewBox="0 0 300 140" aria-hidden="true"><g class="envelope-filigree-side"><path d="M18 25c19-15 42-8 40 11-2 14-20 20-27 8-6-11 8-21 17-13 7 6 3 18 10 29 7 12 19 16 32 20 19 6 29 18 27 33-2 14-20 18-27 6-7-11 7-23 17-15"/><path d="M34 61c9 1 16 7 18 17 2 12-7 22-18 23M65 83c-2 15 7 27 23 34M90 74c9-13 21-17 34-10"/></g><g class="envelope-filigree-side" transform="translate(300 0) scale(-1 1)"><path d="M18 25c19-15 42-8 40 11-2 14-20 20-27 8-6-11 8-21 17-13 7 6 3 18 10 29 7 12 19 16 32 20 19 6 29 18 27 33-2 14-20 18-27 6-7-11 7-23 17-15"/><path d="M34 61c9 1 16 7 18 17 2 12-7 22-18 23M65 83c-2 15 7 27 23 34M90 74c9-13 21-17 34-10"/></g><path class="envelope-filigree-center" d="M150 110c-18-15-16-32 0-52 16 20 18 37 0 52Zm0-39c-11 8-14 20-12 32m12-32c11 8 14 20 12 32M135 116c-10 2-18 8-23 17m53-17c10 2 18 8 23 17"/></svg></span><span class="envelope-seal"><span class="envelope-seal-mark"></span></span></span>`
  const safeInitial = Array.from(String(initial).trim())[0]?.toLocaleUpperCase('es-MX') || 'Q'
  stage.querySelector('.envelope-seal-mark').textContent = safeInitial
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
