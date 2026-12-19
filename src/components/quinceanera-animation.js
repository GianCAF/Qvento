import { DEFAULT_THEME } from '../config.js'
import { isHexColor } from '../utils/validators.js'

const COLOR_FIELDS = {
  '--qv-dress-color': ['quinceanera_dress_color', DEFAULT_THEME.quinceanera_dress_color],
  '--qv-skin-color': ['quinceanera_skin_color', DEFAULT_THEME.quinceanera_skin_color],
  '--qv-hair-color': ['quinceanera_hair_color', DEFAULT_THEME.quinceanera_hair_color],
  '--qv-crown-color': ['quinceanera_crown_color', DEFAULT_THEME.quinceanera_crown_color],
}

export function renderQuinceaneraAnimation(container, theme = {}) {
  container.querySelector(':scope > .qv-character-layer')?.remove()
  if (theme.character_animation !== 'quinceanera') return null
  const layer = container.ownerDocument.createElement('div')
  layer.className = 'qv-character-layer'
  layer.setAttribute('aria-hidden', 'true')
  Object.entries(COLOR_FIELDS).forEach(([property, [key, fallback]]) => {
    layer.style.setProperty(property, isHexColor(theme[key]) ? theme[key].toUpperCase() : fallback)
  })
  layer.innerHTML = `<svg class="qv-quinceanera" viewBox="0 0 300 480" focusable="false">
    <defs>
      <linearGradient id="qv-dress-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="qv-dress-stop-light"/><stop offset=".55" class="qv-dress-stop"/><stop offset="1" class="qv-dress-stop-shadow"/></linearGradient>
      <linearGradient id="qv-hair-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="qv-hair-stop-light"/><stop offset="1" class="qv-hair-stop"/></linearGradient>
    </defs>
    <ellipse class="qv-dancer-shadow" cx="150" cy="458" rx="105" ry="14" />
    <g class="qv-dancer-sparkles"><path d="m42 244 4 9 9 4-9 4-4 9-4-9-9-4 9-4Zm218-79 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm-9 173 4 9 9 4-9 4-4 9-4-9-9-4 9-4Z"/><circle cx="48" cy="318" r="3"/><circle cx="256" cy="280" r="3"/></g>
    <g class="qv-dancer-body">
      <path class="qv-hair-back" d="M95 111c-28 36-31 104-8 145 12 21 32 25 59 14 25 14 51 10 65-13 26-43 21-116-7-151-24-30-83-27-109 5Z" />
      <path class="qv-hair-highlight" d="M102 121c-19 38-20 88-4 121M119 105c-16 47-12 103 3 142M196 119c18 42 16 91-1 127" />
      <g class="qv-dancer-head">
        <circle class="qv-skin qv-ear" cx="102" cy="123" r="12"/><circle class="qv-skin qv-ear" cx="200" cy="123" r="12"/>
        <ellipse class="qv-skin qv-face" cx="151" cy="111" rx="52" ry="61" />
        <path class="qv-hair" d="M99 104c-1-51 31-75 67-67 31 7 48 34 38 72-17-6-27-20-33-39-17 22-41 34-72 34Z" />
        <path class="qv-hair qv-side-curl" d="M102 95c-14 22-11 50 5 67l11-15c-11-18-12-34-5-50Z" />
        <path class="qv-hair qv-side-curl" d="M198 94c14 23 11 51-5 69l-11-16c11-17 12-34 5-50Z" />
        <g class="qv-face-details"><path class="qv-brow" d="M119 105c8-7 17-7 25-1M161 104c8-6 17-5 23 2"/><path class="qv-eye" d="M120 119c7 7 15 7 22 0M161 119c7 7 15 7 21 0"/><path class="qv-nose" d="M153 121c-2 10-1 15 5 17"/><path class="qv-smile" d="M137 146c10 11 24 11 34 0"/><ellipse class="qv-cheek" cx="119" cy="137" rx="10" ry="6"/><ellipse class="qv-cheek" cx="184" cy="137" rx="10" ry="6"/></g>
        <g class="qv-crown">
          <path class="qv-crown-band" d="M101 61c31-13 65-13 99 0l-4 10c-30-10-60-10-91 0Z"/>
          <path class="qv-crown-arches" d="M108 59c5-23 19-26 29-5 2-29 15-40 25-7 9-25 24-24 31 7"/>
          <path class="qv-crown-loop" d="M116 54c-7-13 8-22 17-10M143 48c-11-13-1-29 8-38 10 9 20 25 8 38M169 45c10-12 25-3 18 10"/>
          <path class="qv-crown-center" d="M151 43c-13-11-9-24 0-34 9 10 13 23 0 34Z"/>
          <circle class="qv-crown-jewel" cx="119" cy="51" r="4"/><circle class="qv-crown-jewel" cx="137" cy="51" r="4"/><circle class="qv-crown-jewel" cx="164" cy="50" r="4"/><circle class="qv-crown-jewel" cx="184" cy="51" r="4"/>
        </g>
      </g>
      <path class="qv-skin qv-neck" d="M136 162h30l5 30h-40Z" />
      <path class="qv-necklace" d="M126 183c14 17 34 17 50 0"/><circle class="qv-necklace-jewel" cx="151" cy="199" r="5"/>
      <g class="qv-arm-motion qv-arm-left"><path class="qv-arm" d="M116 198c-20 15-25 37-12 50"/></g>
      <g class="qv-arm-motion qv-arm-right"><path class="qv-arm" d="M183 198c27 11 36 40 54 63 11 14 24 17 34 6"/></g>
      <path class="qv-dress-bodice" d="M111 184c11-9 25-6 39 5 14-11 29-14 41-5l8 86H101Z" />
      <path class="qv-bodice-panel" d="M150 190v75M112 193c11 16 22 22 38 22 16 0 28-7 40-23" />
      <path class="qv-waist-band" d="M101 258c31 10 65 10 98 0l3 17c-34 12-69 12-104 0Z"/>
      <g class="qv-dress-skirt">
        <path class="qv-dress-main" d="M99 267c-18 44-49 97-77 165 69 25 187 25 256 0-29-68-60-122-78-165-25 17-76 17-101 0Z" />
        <path class="qv-dress-layer qv-dress-layer-top" d="M91 279c25 30 92 34 119 0l25 56c-43 27-126 26-170 0Z" />
        <path class="qv-dress-layer qv-dress-layer-middle" d="M62 333c50 31 126 33 177 0l23 54c-61 32-163 31-224 0Z" />
        <path class="qv-dress-layer qv-dress-layer-bottom" d="M37 389c65 33 162 34 227 0l14 43c-69 25-187 25-256 0Z" />
        <path class="qv-dress-highlight" d="M150 280c-12 62-15 111-9 153M106 284c-24 58-38 105-41 143M195 284c24 57 38 104 42 143" />
        <g class="qv-dress-glitter"><path d="m99 319 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm89 42 4 9 9 4-9 4-4 9-4-9-9-4 9-4Zm-73 35 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm91-81 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle cx="79" cy="365" r="2"/><circle cx="224" cy="411" r="2"/><circle cx="159" cy="337" r="2"/></g>
      </g>
      <g class="qv-hand-motion qv-arm-left"><path class="qv-arm qv-foreground-arm" d="M104 248c9 9 21 11 35 12"/><ellipse class="qv-skin qv-hand" cx="139" cy="260" rx="9" ry="7"/></g>
      <g class="qv-hand-motion qv-arm-right"><ellipse class="qv-skin qv-hand" cx="270" cy="267" rx="9" ry="7"/></g>
      <g class="qv-bouquet"><path class="qv-bouquet-stems" d="M137 263c4 20 7 34 9 49M148 262c0 21 1 36 2 52M158 263c-3 20-5 34-6 49"/><path class="qv-bouquet-leaf" d="M133 257c-12-1-18-8-18-18 12 0 19 6 22 15M158 258c13-2 19-9 19-20-12 1-20 7-23 17M143 250c-7-10-4-20 5-27 7 9 8 19 2 27"/><g class="qv-bouquet-flowers"><circle cx="129" cy="247" r="12"/><circle cx="147" cy="239" r="14"/><circle cx="164" cy="249" r="12"/><circle cx="147" cy="258" r="13"/></g><g class="qv-flower-centers"><circle cx="129" cy="247" r="4"/><circle cx="147" cy="239" r="5"/><circle cx="164" cy="249" r="4"/><circle cx="147" cy="258" r="4"/></g></g>
    </g>
  </svg>`
  container.append(layer)
  return layer
}
