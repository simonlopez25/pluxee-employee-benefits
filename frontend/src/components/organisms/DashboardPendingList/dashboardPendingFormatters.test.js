import { describe, expect, it } from 'vitest'
import { formatPendingMeta, formatShortDate } from './dashboardPendingFormatters'

describe('formatShortDate', () => {
  it('abrevia el mes y conserva el día con dos cifras', () => {
    expect(formatShortDate('2026-11-12')).toBe('12 nov 2026')
    expect(formatShortDate('2026-11-09')).toBe('09 nov 2026')
  })

  it('devuelve cadena vacía si la fecha no es válida', () => {
    expect(formatShortDate('')).toBe('')
    expect(formatShortDate('sin-fecha')).toBe('')
  })
})

describe('formatPendingMeta', () => {
  it('une empleado, beneficio y fecha', () => {
    const item = { employeeName: 'Lucía Ferrer', benefitName: 'Comida', expenseDate: '2026-11-12' }

    expect(formatPendingMeta(item)).toBe('Lucía Ferrer · Comida · 12 nov 2026')
  })
})
