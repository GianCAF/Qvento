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
    expect(layer.querySelector('.qv-face-details')).not.toBeNull()
    expect(layer.querySelector('.qv-bouquet')).not.toBeNull()
    const bodice = layer.querySelector('.qv-dress-bodice')
    const hand = layer.querySelector('.qv-hand-motion')
    const bouquet = layer.querySelector('.qv-bouquet')
    expect(Boolean(bodice.compareDocumentPosition(hand) & document.defaultView.Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    expect(Boolean(hand.compareDocumentPosition(bouquet) & document.defaultView.Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
    expect(hand.querySelector('.qv-foreground-arm')).not.toBeNull()
    expect(layer.querySelector('.qv-crown-loop')).not.toBeNull()
    expect(layer.querySelectorAll('.qv-crown-jewel')).toHaveLength(4)
    expect(layer.querySelectorAll('.qv-dress-layer')).toHaveLength(3)
    expect(layer.style.getPropertyValue('--qv-dress-color')).toBe('#123ABC')
    expect(layer.style.getPropertyValue('--qv-skin-color')).toBe('#D99572')
    renderQuinceaneraAnimation(section, { character_animation: 'quinceanera' })
    expect(section.querySelectorAll('.qv-character-layer')).toHaveLength(1)
    expect(renderQuinceaneraAnimation(section, { character_animation: 'unknown' })).toBeNull()
  })
})
