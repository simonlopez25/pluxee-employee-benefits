import { useCallback, useEffect, useState } from 'react'
import { getDepartments } from '../services/departmentService'
import { getMonthlyBudgets } from '../services/budgetService'
import { mergeDepartmentsWithBudgets } from '../utils/departments'
import { firstDayOfMonth } from '../utils/dates'

export function useDepartments() {
  const [departments, setDepartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadDepartments = async () => {
      try {
        const data = await getDepartments()
        let monthlyBudgetsData = null

        try {
          monthlyBudgetsData = await getMonthlyBudgets(firstDayOfMonth())
        } catch {
          monthlyBudgetsData = null
        }

        if (!isCancelled) {
          setDepartments(mergeDepartmentsWithBudgets(data, monthlyBudgetsData))
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar los departamentos')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadDepartments()

    return () => {
      isCancelled = true
    }
  }, [refreshTrigger])

  const refetch = useCallback(() => {
    setIsLoading(true)
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  return { departments, isLoading, errorMessage, refetch }
}
