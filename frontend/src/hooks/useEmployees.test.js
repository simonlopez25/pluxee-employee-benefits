import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useEmployees } from './useEmployees'
import { getUsers } from '../services/userService'
import { getDepartments } from '../services/departmentService'

vi.mock('../services/userService', () => ({
  getUsers: vi.fn(),
}))

vi.mock('../services/departmentService', () => ({
  getDepartments: vi.fn(),
}))

const sampleEmployees = [{ id: 1, fullName: 'Ana Pérez', departmentId: 1 }]
const sampleDepartments = [{ id: 1, name: 'Ingeniería' }]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useEmployees', () => {
  it('carga empleados y departamentos en paralelo', async () => {
    getUsers.mockResolvedValue(sampleEmployees)
    getDepartments.mockResolvedValue(sampleDepartments)

    const { result } = renderHook(() => useEmployees())

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.employees).toEqual(sampleEmployees)
    expect(result.current.departments).toEqual(sampleDepartments)
    expect(result.current.errorMessage).toBeNull()
  })

  it('expone un mensaje de error si falla alguna de las dos peticiones', async () => {
    getUsers.mockRejectedValue(new Error('Error al cargar la plantilla'))
    getDepartments.mockResolvedValue(sampleDepartments)

    const { result } = renderHook(() => useEmployees())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.employees).toEqual([])
    expect(result.current.errorMessage).toBe('Error al cargar la plantilla')
  })

  it('refetch vuelve a disparar la carga', async () => {
    getUsers.mockResolvedValue(sampleEmployees)
    getDepartments.mockResolvedValue(sampleDepartments)

    const { result } = renderHook(() => useEmployees())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    getUsers.mockClear()
    act(() => {
      result.current.refetch()
    })

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(getUsers).toHaveBeenCalledTimes(1)
  })
})
