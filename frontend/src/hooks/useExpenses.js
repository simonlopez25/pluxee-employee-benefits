import { useCallback, useEffect, useState } from 'react'
import { getExpenses } from '../services/expenseService'

export function useExpenses() {
  const [expenses, setExpenses] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadExpenses = async () => {
      try {
        const data = await getExpenses()
        if (!isCancelled) {
          setExpenses(data)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar los gastos')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    loadExpenses()

    return () => {
      isCancelled = true
    }
  }, [refreshTrigger])

  const refetch = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1)
    setIsRefreshing(true)
  }, [])

  return { expenses, isLoading, isRefreshing, errorMessage, refetch }
}
