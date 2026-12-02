import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useDepartments } from './useDepartments'
import { getDepartments } from '../services/departmentService'
import { getMonthlyBudgets } from '../services/budgetService'

vi.mock('../services/departmentService', () => ({
  getDepartments: vi.fn(),
}))

vi.mock('../services/budgetService', () => ({
  getMonthlyBudgets: vi.fn(),
}))

const sampleDepartments = [
  { id: 1, name: 'Ingeniería', currency: 'EUR', isActive: true, employeeCount: 2 },
  { id: 2, name: 'Marketing', currency: 'EUR', isActive: true, employeeCount: 1 },
]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useDepartments', () => {
  it('carga los departamentos y los combina con el presupuesto mensual', async () => {
    getDepartments.mockResolvedValue(sampleDepartments)
    getMonthlyBudgets.mockResolvedValue({
      departments: [{ department_id: 1, amount: 4500 }],
    })

    const { result } = renderHook(() => useDepartments())

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.departments).toHaveLength(2)
    expect(result.current.departments[0].monthlyBudget).toEqual({ department_id: 1, amount: 4500 })
    expect(result.current.departments[1].monthlyBudget).toBeNull()
    expect(result.current.errorMessage).toBeNull()
  })

  it('sigue cargando los departamentos aunque falle la consulta de presupuestos', async () => {
    getDepartments.mockResolvedValue(sampleDepartments)
    getMonthlyBudgets.mockRejectedValue(new Error('budgets down'))

    const { result } = renderHook(() => useDepartments())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.departments).toHaveLength(2)
    expect(result.current.departments.every((dept) => dept.monthlyBudget === null)).toBe(true)
    expect(result.current.errorMessage).toBeNull()
  })

  it('expone un mensaje de error si falla la carga de departamentos', async () => {
    getDepartments.mockRejectedValue(new Error('Error de red'))

    const { result } = renderHook(() => useDepartments())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.departments).toEqual([])
    expect(result.current.errorMessage).toBe('Error de red')
  })

  it('refetch vuelve a disparar la carga', async () => {
    getDepartments.mockResolvedValue(sampleDepartments)
    getMonthlyBudgets.mockResolvedValue({ departments: [] })

    const { result } = renderHook(() => useDepartments())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    getDepartments.mockClear()
    act(() => {
      result.current.refetch()
    })

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(getDepartments).toHaveBeenCalledTimes(1)
  })
})
