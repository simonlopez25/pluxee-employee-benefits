import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCatalog } from './useCatalog'
import { getBenefits } from '../services/benefitService'

vi.mock('../services/benefitService', () => ({
  getBenefits: vi.fn(),
}))

const sampleBenefits = [{ id: 1, name: 'Transporte', isActive: true }]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useCatalog', () => {
  it('carga el catálogo de beneficios', async () => {
    getBenefits.mockResolvedValue(sampleBenefits)

    const { result } = renderHook(() => useCatalog())

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.benefits).toEqual(sampleBenefits)
    expect(result.current.errorMessage).toBeNull()
  })

  it('expone un mensaje de error si falla la carga', async () => {
    getBenefits.mockRejectedValue(new Error('Error al cargar el catálogo'))

    const { result } = renderHook(() => useCatalog())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.benefits).toEqual([])
    expect(result.current.errorMessage).toBe('Error al cargar el catálogo')
  })

  it('refetch vuelve a disparar la carga', async () => {
    getBenefits.mockResolvedValue(sampleBenefits)

    const { result } = renderHook(() => useCatalog())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    getBenefits.mockClear()
    act(() => {
      result.current.refetch()
    })

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(getBenefits).toHaveBeenCalledTimes(1)
  })

  it('permite actualizar benefits y errorMessage desde fuera', async () => {
    getBenefits.mockResolvedValue(sampleBenefits)

    const { result } = renderHook(() => useCatalog())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    act(() => {
      result.current.setBenefits([])
      result.current.setErrorMessage('algo falló')
    })

    expect(result.current.benefits).toEqual([])
    expect(result.current.errorMessage).toBe('algo falló')
  })
})
