import { useCallback, useEffect, useRef, useState } from 'react'
import { getExpenseHistory } from '../services/auditService'

export function useExpenseHistory(expenseId) {
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const isMounted = useRef(true)

  const loadHistory = useCallback(async () => {
    if (!isMounted.current) return

    if (!expenseId) {
      setItems([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setErrorMessage(null)
    try {
      const data = await getExpenseHistory(expenseId)
      if (isMounted.current) {
        setItems(data)
      }
    } catch (error) {
      if (isMounted.current) {
        setErrorMessage(error.message || 'Error al cargar el historial del gasto')
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false)
      }
    }
  }, [expenseId])

  useEffect(() => {
    isMounted.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadHistory()
    return () => {
      isMounted.current = false
    }
  }, [loadHistory])

  const refetch = useCallback(() => {
    loadHistory()
  }, [loadHistory])

  return {
    items,
    isLoading,
    errorMessage,
    refetch,
    setErrorMessage,
  }
}
