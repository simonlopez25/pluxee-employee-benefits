import { useCallback, useEffect, useState } from 'react'
import { getAuditLogs } from '../services/auditService'

export function useAuditLogs(initialFilters = {}) {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(initialFilters.page || 1)
  const [size] = useState(initialFilters.size || 20)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [filters, setFilters] = useState(initialFilters)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false

    const loadLogs = async () => {
      try {
        const currentFilters = {
          ...filters,
          page,
          size,
        }
        const data = await getAuditLogs(currentFilters)
        if (!isCancelled) {
          setItems(data.items)
          setTotal(data.total)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar los logs de auditoría')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadLogs()

    return () => {
      isCancelled = true
    }
  }, [filters, page, size, refreshTrigger])

  const refetch = useCallback(() => {
    setIsLoading(true)
    setErrorMessage(null)
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  const handleFilterChange = useCallback((newFilters) => {
    setIsLoading(true)
    setErrorMessage(null)
    setFilters(newFilters)
    setPage(1)
  }, [])

  const handlePageChange = useCallback((newPage) => {
    setIsLoading(true)
    setErrorMessage(null)
    setPage(newPage)
  }, [])

  return {
    items,
    total,
    page,
    size,
    isLoading,
    errorMessage,
    filters,
    refetch,
    handleFilterChange,
    handlePageChange,
    setErrorMessage,
  }
}
