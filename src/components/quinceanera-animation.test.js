import { describe, expect, it } from 'vitest'
import { JSDOM } from 'jsdom'
import { renderQuinceaneraAnimation } from './quinceanera-animation.js'

describe('renderQuinceaneraAnimation', () => {
  it('renderiza la figura permitida con colores saneados y reemplaza la anterior', () => {
    const document = new JSDOM('<section></section>').window.document
    const section = document.querySelector('section')
    const layer = renderQuinceaneraAnimation(section, {
      character_animation: 'quinceanera',
      quinceanera_dress_color: '#123abc',
      quinceanera_skin_color: 'url(javascript:1)',
    })
    expect(layer.querySelector('.qv-quinceanera')).not.toBeNull()
    expect(layer.querySelector('.qv-dancer-head')).not.toBeNull()
    expect(layer.querySelector('.qv-torso')).not.toBeNull()
    expect(layer.querySelector('.qv-dress-skirt')).not.toBeNull()
    expect(layer.querySelector('.qv-tiara')).not.toBeNull()
    expect(layer.querySelector('.qv-bouquet')).not.toBeNull()
    expect(layer.querySelector('.qv-arm-left')).not.toBeNull()
    expect(layer.querySelector('.qv-arm-right')).not.toBeNull()
    expect(layer.querySelector('.qv-decor')).not.toBeNull()
    expect([...layer.querySelectorAll('path')].every((path) => !path.getAttribute('d')?.includes('<'))).toBe(true)
    expect(layer.style.getPropertyValue('--qv-dress-color')).toBe('#123ABC')
    expect(layer.style.getPropertyValue('--qv-skin-color')).toBe('#D99572')
    renderQuinceaneraAnimation(section, { character_animation: 'quinceanera' })
    expect(section.querySelectorAll('.qv-character-layer')).toHaveLength(1)
    expect(renderQuinceaneraAnimation(section, { character_animation: 'unknown' })).toBeNull()
  })
})
