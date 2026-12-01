import { describe, expect, it } from 'vitest'
import { mergeDepartmentsWithBudgets } from './departments'

describe('mergeDepartmentsWithBudgets', () => {
  const sampleDepartments = [
    { id: 1, name: 'Ingeniería', currency: 'EUR', isActive: true, employeeCount: 2 },
    { id: 2, name: 'Marketing', currency: 'EUR', isActive: true, employeeCount: 1 },
  ]

  it('merges monthly budgets by department_id and falls back to null when missing', () => {
    const monthlyOverview = { departments: [{ department_id: 1, amount: 4500 }] }
    const merged = mergeDepartmentsWithBudgets(sampleDepartments, monthlyOverview)
    expect(merged[0].monthlyBudget).toEqual({ department_id: 1, amount: 4500 })
    expect(merged[1].monthlyBudget).toBeNull()
  })

  it('handles null or empty monthly budgets response gracefully', () => {
    const merged = mergeDepartmentsWithBudgets(sampleDepartments, null)
    expect(merged.every((dept) => dept.monthlyBudget === null)).toBe(true)
  })

  it('returns an empty array when departmentsList is not an array', () => {
    expect(mergeDepartmentsWithBudgets(null, { departments: [] })).toEqual([])
    expect(mergeDepartmentsWithBudgets(undefined, { departments: [] })).toEqual([])
  })
})
