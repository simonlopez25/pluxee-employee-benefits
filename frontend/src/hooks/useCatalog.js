import { useCallback, useEffect, useState } from 'react'
import { getBenefits } from '../services/benefitService'

export function useCatalog() {
  const [benefits, setBenefits] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadBenefits = async () => {
      try {
        const data = await getBenefits()
        if (!isCancelled) {
          setBenefits(data)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar el catálogo de beneficios')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadBenefits()

    return () => {
      isCancelled = true
    }
  }, [refreshTrigger])

  const refetch = useCallback(() => {
    setIsLoading(true)
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  return { benefits, isLoading, errorMessage, setErrorMessage, setBenefits, refetch }
}
