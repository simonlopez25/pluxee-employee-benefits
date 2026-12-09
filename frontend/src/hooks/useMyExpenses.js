import { useEffect, useState } from 'react'
import { getMyExpenses } from '../services/expenseService'

export function useMyExpenses({ status, dateFrom, dateTo } = {}, errorMessage) {
  const [expenses, setExpenses] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getMyExpenses({ status, dateFrom, dateTo })
      .then((data) => {
        if (!cancelled) {
          setExpenses(data)
          setError('')
        }
      })
      .catch(() => {
        if (!cancelled) setError(errorMessage)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [status, dateFrom, dateTo, errorMessage])

  return { expenses, error, loading }
}