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
  layer.innerHTML = `<svg class="qv-quinceanera" viewBox="0 0 220 360" focusable="false">
    <ellipse class="qv-dancer-shadow" cx="110" cy="342" rx="78" ry="11" />
    <g class="qv-dancer-body">
      <path class="qv-hair-back" d="M71 108c-15 30-13 83 4 112l31-20 36 20c18-34 19-83 4-114-12-25-62-25-75 2Z" />
      <g class="qv-dancer-head">
        <ellipse class="qv-skin" cx="109" cy="91" rx="37" ry="43" />
        <path class="qv-hair" d="M73 88c1-39 24-55 50-50 22 4 36 23 31 50-11-5-18-15-22-28-14 17-33 28-59 28Z" />
        <path class="qv-hair" d="M74 83c-7 17-3 37 9 48l7-13c-8-13-9-24-5-34Z" />
        <path class="qv-hair" d="M150 81c9 18 5 38-6 50l-8-13c8-13 9-25 4-35Z" />
        <g class="qv-crown">
          <path d="M79 51 89 28l18 20 14-30 14 30 18-20 3 27Z" />
          <path d="M82 55c22-7 45-7 69 0" />
        </g>
      </g>
      <path class="qv-skin" d="M98 126h23v30H98z" />
      <g class="qv-arm qv-arm-left"><path d="M91 153c-22 7-31 28-43 50-7 13-16 17-24 10" /></g>
      <g class="qv-arm qv-arm-right"><path d="M128 153c22 7 29 29 43 48 8 11 17 13 24 4" /></g>
      <path class="qv-dress-bodice" d="M83 143c15-9 39-9 54 0l8 66H75Z" />
      <g class="qv-dress-skirt">
        <path class="qv-dress-main" d="M76 194c-12 36-33 77-54 136 51 18 125 18 176 0-22-58-42-101-55-136-18 13-48 13-67 0Z" />
        <path class="qv-dress-layer" d="M68 225c22 15 61 18 84 0l17 37c-34 19-84 18-118 0Z" />
        <path class="qv-dress-layer" d="M45 276c40 20 91 21 130 0l15 39c-47 22-111 21-157 0Z" />
        <path class="qv-dress-highlight" d="M107 210c-9 45-12 84-8 120M77 218c-15 39-25 73-27 99M139 218c16 38 25 72 29 99" />
      </g>
    </g>
  </svg>`
  container.append(layer)
  return layer
}
