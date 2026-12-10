import { useCallback, useState } from 'react'
import { downloadExpensesCsv } from '../services/dashboardService'
import { saveBlob } from '../utils/download'

export function useExpensesExport() {
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState(null)

  const exportCsv = useCallback(async (period) => {
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await downloadExpensesCsv(period)
      saveBlob(blob, `gastos_${period.slice(0, 7)}.csv`)
    } catch (error) {
      setExportError(error.message || 'No se ha podido exportar el listado de gastos')
    } finally {
      setIsExporting(false)
    }
  }, [])

  return { isExporting, exportError, exportCsv }
}
