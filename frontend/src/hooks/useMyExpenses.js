import { useEffect, useState } from 'react'
import { getMyExpenses } from '../services/expenseService'

export function useMyExpenses({ status, dateFrom, dateTo } = {}, errorMessage) {
  const [expenses, setExpenses] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [prevKey, setPrevKey] = useState('')
  const key = `${status}\0${dateFrom}\0${dateTo}`

  if (prevKey !== key) {
    setPrevKey(key)
    setLoading(true)
  }

  useEffect(() => {
    let cancelled = false
    getMyExpenses({ status, dateFrom, dateTo })
      .then((data) => {
        if (!cancelled) {
          setExpenses(data)
          setError('')
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(errorMessage)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [status, dateFrom, dateTo, errorMessage])

  return { expenses, error, loading }
}
