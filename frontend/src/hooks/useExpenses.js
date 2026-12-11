import { useCallback, useEffect, useState } from 'react'
import { getExpenses } from '../services/expenseService'

export function useExpenses(status = '') {
  const [expenses, setExpenses] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [size] = useState(10)
  const [counts, setCounts] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [prevStatus, setPrevStatus] = useState(status)

  if (prevStatus !== status) {
    setPrevStatus(status)
    setPage(1)
    setIsLoading(true)
  }

  useEffect(() => {
    let isCancelled = false
    const loadExpenses = async () => {
      try {
        const data = await getExpenses({ status, page, size })
        if (isCancelled) return
        const totalPages = Math.max(1, Math.ceil((data.total || 0) / (data.size || size)))
        if (page > totalPages) {
          setPage(totalPages)
          return
        }
        setExpenses(data.items)
        setTotal(data.total)
        setCounts(data.counts)
        setErrorMessage(null)
        setIsLoading(false)
        setIsRefreshing(false)
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar los gastos')
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    loadExpenses()

    return () => {
      isCancelled = true
    }
  }, [status, page, size, refreshTrigger])

  const refetch = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1)
    setIsRefreshing(true)
  }, [])

  const handlePageChange = useCallback((newPage) => {
    setIsLoading(true)
    setErrorMessage(null)
    setPage(newPage)
  }, [])

  return {
    expenses,
    total,
    page,
    size,
    counts,
    isLoading,
    isRefreshing,
    errorMessage,
    refetch,
    handlePageChange,
  }
}
