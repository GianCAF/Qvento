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
          <path class="envelope-flap-paper" d="M0 0V22c0 14 14 18 20 30 5 10 0 20 11 26 11 6 13 18 25 26 16 10 26 8 40 18 14 10 16 24 32 28 14 4 22 10 32 20 10-10 18-16 32-20 16-4 18-18 32-28 14-10 24-8 40-18 12-8 14-20 25-26 11-6 6-16 11-26 6-12 20-16 20-30V0Z" />
          <g class="envelope-filigree">
            <g class="envelope-filigree-side">
              <path d="M7 12c0 14 14 18 20 30 5 10 0 20 11 26 11 6 13 18 25 26 16 10 26 8 40 18 10 7 21 8 25 18 3 8-6 12-10 6-3-5 3-9 6-5M27 42c-7-4-13 2-10 8 2 4 8 2 7-2M63 94c-5-10 1-20 11-22 8-1 12 6 8 11-3 3-8 1-7-3M103 112c3-8 11-12 19-9" />
            </g>
            <g class="envelope-filigree-side" transform="translate(320 0) scale(-1 1)">
              <path d="M7 12c0 14 14 18 20 30 5 10 0 20 11 26 11 6 13 18 25 26 16 10 26 8 40 18 10 7 21 8 25 18 3 8-6 12-10 6-3-5 3-9 6-5M27 42c-7-4-13 2-10 8 2 4 8 2 7-2M63 94c-5-10 1-20 11-22 8-1 12 6 8 11-3 3-8 1-7-3M103 112c3-8 11-12 19-9" />
            </g>
            <path class="envelope-filigree-center" d="M160 30c-15 14-15 38 0 56 15-18 15-42 0-56Zm0 8v44m0 6c-20-4-30-22-26-40 14 4 24 18 26 40Zm0 0c20-4 30-22 26-40-14 4-24 18-26 40Zm0 40c-6-8-4-18 0-26 4 8 6 18 0 26Zm-14 12c-8-2-14-8-16-16m44 16c8-2 14-8 16-16" />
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
