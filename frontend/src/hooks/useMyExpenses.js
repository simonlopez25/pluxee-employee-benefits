import { useCallback, useEffect, useState } from 'react'
import { getMyExpenses } from '../services/expenseService'

export function useMyExpenses({ status, dateFrom, dateTo } = {}, errorMessage) {
  const [expenses, setExpenses] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [size] = useState(20)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [prevKey, setPrevKey] = useState('')
  const key = `${status}\0${dateFrom}\0${dateTo}`

  if (prevKey !== key) {
    setPrevKey(key)
    setLoading(true)
    setPage(1)
  }

  useEffect(() => {
    let cancelled = false
    getMyExpenses({ status, dateFrom, dateTo, page, size })
      .then((data) => {
        if (!cancelled) {
          setExpenses(data.items)
          setTotal(data.total)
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
  }, [status, dateFrom, dateTo, page, size, errorMessage])

  const handlePageChange = useCallback((newPage) => {
    setLoading(true)
    setError('')
    setPage(newPage)
  }, [])

  return { expenses, total, page, size, error, loading, handlePageChange }
}
