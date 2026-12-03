import { useCallback, useEffect, useState } from 'react'
import { getPackageAssignments } from '../services/assignmentService'

export function usePackageAssignments(packageId) {
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadRows = async () => {
      try {
        const data = await getPackageAssignments(packageId)
        if (!isCancelled) {
          setRows(data)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar las asignaciones')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadRows()

    return () => {
      isCancelled = true
    }
  }, [packageId, refreshTrigger])

  const refetch = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  return { rows, isLoading, errorMessage, refetch }
}
