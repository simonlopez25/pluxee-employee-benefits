import { describe, expect, it } from 'vitest'
import {
  formatBudgetLabel,
  formatEmployeeLabel,
  formatPackagesSummary,
} from './departmentCardFormatters'

describe('departmentCardFormatters', () => {
  it('formats employee counts with singular and plural', () => {
    expect(formatEmployeeLabel(0)).toBe('0 empleados')
    expect(formatEmployeeLabel(1)).toBe('1 empleado')
    expect(formatEmployeeLabel(2)).toBe('2 empleados')
  })

  it('formats up to 2 active packages and appends +N for extra packages', () => {
    expect(formatPackagesSummary([])).toEqual({
      visibleNames: [],
      extraCount: 0,
      isEmpty: true,
    })
    expect(formatPackagesSummary([{ id: 1, name: 'Guardería' }])).toEqual({
      visibleNames: ['Guardería'],
      extraCount: 0,
      isEmpty: false,
    })
    expect(
      formatPackagesSummary([
        { id: 10, name: 'Transporte' },
        { id: 11, name: 'Formación' },
        { id: 12, name: 'Comida' },
      ])
    ).toEqual({
      visibleNames: ['Transporte', 'Formación'],
      extraCount: 1,
      isEmpty: false,
    })
  })

  it('formats the monthly budget in euros or shows a fallback', () => {
    expect(formatBudgetLabel({ allocatedAmount: '18000' })).toMatch(/^18\.000,00\s€$/)
    expect(formatBudgetLabel({ amount: 950.5 }, 'EUR')).toMatch(/^950,50\s€$/)
    expect(formatBudgetLabel(null)).toBe('Sin presupuesto')
  })
})
