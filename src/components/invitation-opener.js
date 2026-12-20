const ENVELOPE_BOW_MARKUP = `
  <path class="envelope-bow-paper" d="M-8-3C-26-30-58-38-56-12-54 8-30 12-8 4Z" />
  <path class="envelope-bow-paper" d="M8-3C26-30 58-38 56-12 54 8 30 12 8 4Z" />
  <path class="envelope-bow-fold" d="M-12-4C-28-14-42-18-50-14M-12 0C-28-4-42-6-52-4M12-4C28-14 42-18 50-14M12 0C28-4 42-6 52-4" />
  <path class="envelope-bow-cream" d="M-8 3C-28-3-52 1-48 11-44 19-22 15-8 9Z" />
  <path class="envelope-bow-cream" d="M8 3C28-3 52 1 48 11 44 19 22 15 8 9Z" />
  <path class="envelope-bow-cream" d="M-6 8C-14 22-26 38-36 52L-24 48-17 62C-10 44-5 26-2 10Z" />
  <path class="envelope-bow-cream" d="M6 8C14 22 26 38 36 52L24 48 17 62C10 44 5 26 2 10Z" />
  <path class="envelope-bow-fold" d="M-8 14C-14 26-20 36-26 46M8 14C14 26 20 36 26 46" />
  <rect class="envelope-bow-cream" x="-9" y="-9" width="18" height="18" rx="5" />`

export function createInvitationBow(ownerDocument) {
  const bow = ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg')
  bow.classList.add('scene-card-bow')
  bow.setAttribute('viewBox', '-62 -62 124 124')
  bow.setAttribute('aria-hidden', 'true')
  bow.setAttribute('focusable', 'false')
  bow.innerHTML = `<g class="envelope-bow">${ENVELOPE_BOW_MARKUP}</g>`
  return bow
}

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
          <path class="envelope-flap-paper" d="M0 0L0 22 C0 36 14 40 20 52 C25 62 20 72 31 78 C42 84 44 96 56 104 C72 114 82 112 96 122 C110 132 112 146 128 150 C142 154 150 160 160 170C170 160 178 154 192 150C208 146 210 132 224 122C238 112 248 114 264 104C276 96 278 84 289 78C300 72 295 62 300 52C306 40 320 36 320 22L320 0L320 0Z" />
          <g class="envelope-filigree">
            <g class="envelope-filigree-side">
              <path d="M7 12C7 26 21 30 27 42C32 52 27 62 38 68C49 74 51 86 63 94C79 104 89 102 103 112C113 119 124 120 128 130C131 138 122 142 118 136C115 131 121 127 124 131M27 42C20 38 14 44 17 50C19 54 25 52 24 48M63 94C58 84 64 74 74 72C82 71 86 78 82 83C79 86 74 84 75 80M103 112C106 104 114 100 122 103" />
            </g>
            <g class="envelope-filigree-side" transform="translate(320 0) scale(-1 1)">
              <path d="M7 12C7 26 21 30 27 42C32 52 27 62 38 68C49 74 51 86 63 94C79 104 89 102 103 112C113 119 124 120 128 130C131 138 122 142 118 136C115 131 121 127 124 131M27 42C20 38 14 44 17 50C19 54 25 52 24 48M63 94C58 84 64 74 74 72C82 71 86 78 82 83C79 86 74 84 75 80M103 112C106 104 114 100 122 103" />
            </g>
          </g>
          <g class="envelope-bow" transform="translate(160 80)">
            ${ENVELOPE_BOW_MARKUP}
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
