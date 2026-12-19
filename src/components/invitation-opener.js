export function renderInvitationOpener(container, { initial = 'Q', onOpen, onOpened } = {}) {
  const opener = container.ownerDocument.createElement('div')
  opener.className = 'invitation-opener'
  const button = container.ownerDocument.createElement('button')
  button.type = 'button'
  button.className = 'invitation-opener-button'
  button.setAttribute('aria-label', 'Toca para abrir tu invitación')
  const stage = container.ownerDocument.createElement('span')
  stage.className = 'envelope-stage'
  stage.innerHTML = `
    <span class="envelope-shadow"></span>
    <span class="invitation-envelope">
      <span class="envelope-letter"><span class="envelope-letter-mark">Q</span></span>
      <span class="envelope-back"></span>
      <svg class="envelope-body" viewBox="0 0 320 180" preserveAspectRatio="none" aria-hidden="true">
        <rect class="envelope-body-paper" x="3" y="3" width="314" height="174" rx="5" />
        <path class="envelope-body-fold" d="M4 5 160 99 316 5M4 176 113 86M316 176 207 86" />
        <path class="envelope-body-fold-secondary" d="M4 15 160 109 316 15M18 176 117 94M302 176 203 94" />
      </svg>
      <span class="envelope-flap">
        <svg class="envelope-flap-art" viewBox="0 0 320 170" preserveAspectRatio="none" aria-hidden="true">
          <path class="envelope-flap-paper" d="M3 3H317V42c-16 9-24 23-38 29-18 8-29 22-47 27-21 6-32 19-50 24-12 3-18 14-22 28-4-14-10-25-22-28-18-5-29-18-50-24-18-5-29-19-47-27C27 65 19 51 3 42Z" />
          <g class="envelope-filigree">
            <g class="envelope-filigree-side">
              <path d="M18 27c24-17 46-4 37 15-7 14-29 9-26-7 2-11 18-13 24-2 7 13 5 29 17 39 12 11 31 8 39 22 8 13-2 30-17 27-13-3-15-20-4-27 11-7 24 1 28 14" />
              <path d="M48 64c-13 4-19 16-14 29M67 77c-4 19 6 34 26 42M91 82c8-15 20-21 35-18" />
            </g>
            <g class="envelope-filigree-side" transform="translate(320 0) scale(-1 1)">
              <path d="M18 27c24-17 46-4 37 15-7 14-29 9-26-7 2-11 18-13 24-2 7 13 5 29 17 39 12 11 31 8 39 22 8 13-2 30-17 27-13-3-15-20-4-27 11-7 24 1 28 14" />
              <path d="M48 64c-13 4-19 16-14 29M67 77c-4 19 6 34 26 42M91 82c8-15 20-21 35-18" />
            </g>
            <path class="envelope-filigree-center" d="M160 126c-20-17-18-38 0-61 18 23 20 44 0 61Zm0-47c-12 9-16 23-13 38m13-38c12 9 16 23 13 38M143 132c-12 2-22 9-28 20m62-20c12 2 22 9 28 20" />
          </g>
        </svg>
      </span>
      <span class="envelope-seal"><span class="envelope-seal-mark"></span></span>
    </span>`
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
