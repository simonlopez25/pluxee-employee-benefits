import { describe, expect, it } from 'vitest'
import { calculatePercent, formatAmountsLabel } from './dashboardDepartmentsFormatters'

describe('calculatePercent', () => {
  it('calcula el porcentaje consumido sobre lo asignado', () => {
    expect(calculatePercent(500, 2000)).toBe(25)
  })

  it('devuelve 0 si no hay importe asignado', () => {
    expect(calculatePercent(100, 0)).toBe(0)
    expect(calculatePercent(100, undefined)).toBe(0)
  })
})

describe('formatAmountsLabel', () => {
  it('muestra consumido y asignado con la divisa del grupo', () => {
    expect(formatAmountsLabel(140, 2000, 'EUR')).toMatch(/140,00.*€ de 2\.?000,00.*€/)
  })

  it('usa euros si el grupo no indica divisa', () => {
    expect(formatAmountsLabel(10, 100)).toMatch(/€/)
  })
})
