import { useCallback, useEffect, useState } from 'react'
import { firstDayOfMonth } from '../utils/dates'
import { getDashboard } from '../services/dashboardService'

export function useDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState(firstDayOfMonth)
  const [dashboard, setDashboard] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadDashboard = async () => {
      try {
        const data = await getDashboard(selectedPeriod)
        if (!isCancelled) {
          setDashboard(data)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar las métricas del dashboard')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      isCancelled = true
    }
  }, [selectedPeriod, refreshTrigger])

  const changePeriod = useCallback((newPeriod) => {
    setIsLoading(true)
    setSelectedPeriod(newPeriod)
  }, [])

  const refetch = useCallback(() => {
    setIsLoading(true)
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  return {
    selectedPeriod,
    dashboard,
    isLoading,
    errorMessage,
    changePeriod,
    refetch,
  }
}
