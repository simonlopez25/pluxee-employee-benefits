import { useCallback, useEffect, useRef, useState } from 'react'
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
  const isMounted = useRef(true)

  const loadLogs = useCallback(async () => {
    if (!isMounted.current) return
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const currentFilters = {
        ...filters,
        page,
        size,
      }
      const data = await getAuditLogs(currentFilters)
      if (isMounted.current) {
        setItems(data.items)
        setTotal(data.total)
      }
    } catch (error) {
      if (isMounted.current) {
        setErrorMessage(error.message || 'Error al cargar los logs de auditoría')
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false)
      }
    }
  }, [filters, page, size])

  useEffect(() => {
    isMounted.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadLogs()
    return () => {
      isMounted.current = false
    }
  }, [loadLogs, refreshTrigger])

  const refetch = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  const handleFilterChange = useCallback((newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
    setPage(1)
  }, [])

  const handlePageChange = useCallback((newPage) => {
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
