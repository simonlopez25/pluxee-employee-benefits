import { useCallback, useEffect, useState } from 'react'
import { getExpenseHistory } from '../services/auditService'

export function useExpenseHistory(expenseId) {
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(Boolean(expenseId))
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    if (!expenseId) {
      return undefined
    }

    let isCancelled = false

    const loadHistory = async () => {
      try {
        const data = await getExpenseHistory(expenseId)
        if (!isCancelled) {
          setItems(data)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar el historial del gasto')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadHistory()

    return () => {
      isCancelled = true
    }
  }, [expenseId, refreshTrigger])

  const refetch = useCallback(() => {
    if (!expenseId) {
      setItems([])
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setErrorMessage(null)
    setRefreshTrigger((prev) => prev + 1)
  }, [expenseId])

  return {
    items: expenseId ? items : [],
    isLoading: expenseId ? isLoading : false,
    errorMessage,
    refetch,
    setErrorMessage,
  }
}
