import { describe, expect, it } from 'vitest'
import { getIconNameByBenefitName } from './benefitIcons'

describe('getIconNameByBenefitName', () => {
  it.each([
    ['Comida', 'restaurant'],
    ['Restaurante', 'restaurant'],
    ['Transporte', 'transport'],
    ['Formación', 'training'],
    ['Salud', 'health'],
    ['Guardería', 'daycare'],
  ])('%s usa el icono %s', (name, expected) => {
    expect(getIconNameByBenefitName(name)).toBe(expected)
  })

  it('usa el icono de catálogo si no reconoce el beneficio', () => {
    expect(getIconNameByBenefitName('Gimnasio')).toBe('catalog')
  })

  it('no falla sin nombre', () => {
    expect(getIconNameByBenefitName()).toBe('catalog')
  })
})
