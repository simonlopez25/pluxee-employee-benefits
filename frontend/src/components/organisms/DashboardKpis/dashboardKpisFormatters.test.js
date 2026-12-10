import { describe, expect, it } from 'vitest'
import { formatCountLabel, formatPercent } from './dashboardKpisFormatters'

describe('formatPercent', () => {
  it('usa coma decimal y un decimal como máximo', () => {
    expect(formatPercent(32.48)).toBe('32,5%')
  })

  it('devuelve 0% sin valor', () => {
    expect(formatPercent()).toBe('0%')
  })
})

describe('formatCountLabel', () => {
  it('usa el singular con uno', () => {
    expect(formatCountLabel(1, 'grupo', 'grupos')).toBe('1 grupo')
  })

  it('usa el plural con cero o varios', () => {
    expect(formatCountLabel(0, 'grupo', 'grupos')).toBe('0 grupos')
    expect(formatCountLabel(4, 'grupo', 'grupos')).toBe('4 grupos')
  })
})
