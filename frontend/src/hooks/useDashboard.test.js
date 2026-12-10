import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useDashboard } from './useDashboard'
import { getDashboard } from '../services/dashboardService'

vi.mock('../services/dashboardService', () => ({
  getDashboard: vi.fn(),
}))

const sampleDashboard = {
  period: '2026-12-01',
  hasBudget: true,
  employees: { withPackage: 7, total: 8 },
  budget: { globalAmount: 75000, groupsCount: 4 },
  departments: [],
  assigned: { amount: 24360, percentOfBudget: 32.48 },
  consumed: { amount: 817, approvedAmount: 700, pendingAmount: 117, pendingCount: 4 },
  byBenefit: [],
  pending: [],
  pendingTotalCount: 4,
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useDashboard', () => {
  it('carga las métricas del mes actual', async () => {
    getDashboard.mockResolvedValue(sampleDashboard)

    const { result } = renderHook(() => useDashboard())

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.dashboard).toEqual(sampleDashboard)
    expect(result.current.errorMessage).toBeNull()
    expect(getDashboard).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-01$/))
  })

  it('expone un mensaje de error si falla la carga', async () => {
    getDashboard.mockRejectedValue(new Error('Error de red'))

    const { result } = renderHook(() => useDashboard())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.dashboard).toBeNull()
    expect(result.current.errorMessage).toBe('Error de red')
  })

  it('changePeriod vuelve a disparar la carga con el nuevo periodo', async () => {
    getDashboard.mockResolvedValue(sampleDashboard)

    const { result } = renderHook(() => useDashboard())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    getDashboard.mockClear()
    act(() => {
      result.current.changePeriod('2026-11-01')
    })

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(getDashboard).toHaveBeenCalledWith('2026-11-01')
  })

  it('refetch vuelve a cargar los datos', async () => {
    getDashboard.mockResolvedValue(sampleDashboard)

    const { result } = renderHook(() => useDashboard())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    getDashboard.mockClear()
    act(() => {
      result.current.refetch()
    })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(getDashboard).toHaveBeenCalledTimes(1)
  })
})
