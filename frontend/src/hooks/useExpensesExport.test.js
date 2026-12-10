import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useExpensesExport } from './useExpensesExport'
import { downloadExpensesCsv } from '../services/dashboardService'
import { saveBlob } from '../utils/download'

vi.mock('../services/dashboardService', () => ({
  downloadExpensesCsv: vi.fn(),
}))

vi.mock('../utils/download', () => ({
  saveBlob: vi.fn(),
}))

beforeEach(() => {
  vi.resetAllMocks()
})

describe('useExpensesExport', () => {
  it('descarga el CSV del periodo y lo guarda con el nombre del mes', async () => {
    const blob = new Blob(['id;importe'])
    downloadExpensesCsv.mockResolvedValue(blob)
    const { result } = renderHook(() => useExpensesExport())

    await act(async () => {
      await result.current.exportCsv('2026-12-01')
    })

    expect(downloadExpensesCsv).toHaveBeenCalledWith('2026-12-01')
    expect(saveBlob).toHaveBeenCalledWith(blob, 'gastos_2026-12.csv')
    expect(result.current.exportError).toBeNull()
    expect(result.current.isExporting).toBe(false)
  })

  it('expone el error y no guarda nada si la descarga falla', async () => {
    downloadExpensesCsv.mockRejectedValue(new Error('Acceso denegado'))
    const { result } = renderHook(() => useExpensesExport())

    await act(async () => {
      await result.current.exportCsv('2026-12-01')
    })

    expect(saveBlob).not.toHaveBeenCalled()
    expect(result.current.exportError).toBe('Acceso denegado')
    expect(result.current.isExporting).toBe(false)
  })

  it('limpia el error anterior al volver a exportar', async () => {
    downloadExpensesCsv.mockRejectedValueOnce(new Error('Fallo'))
    downloadExpensesCsv.mockResolvedValueOnce(new Blob(['x']))
    const { result } = renderHook(() => useExpensesExport())

    await act(async () => {
      await result.current.exportCsv('2026-12-01')
    })
    expect(result.current.exportError).toBe('Fallo')

    await act(async () => {
      await result.current.exportCsv('2026-12-01')
    })
    expect(result.current.exportError).toBeNull()
  })
})
