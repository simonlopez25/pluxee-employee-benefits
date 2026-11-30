import { useCallback, useEffect, useMemo, useState } from 'react'
import { firstDayOfMonth } from '../utils/dates'
import {
  getActiveBenefits,
  getActiveDepartments,
  getMonthlyBudgets,
} from '../services/budgetService'

export function useBudgets() {
  const [selectedPeriod, setSelectedPeriod] = useState(firstDayOfMonth)
  const [overview, setOverview] = useState(null)
  const [activeDepartments, setActiveDepartments] = useState([])
  const [activeBenefits, setActiveBenefits] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadBudgetData = async () => {
      try {
        const [overviewData, deptsData, benefitsData] = await Promise.all([
          getMonthlyBudgets(selectedPeriod),
          getActiveDepartments(),
          getActiveBenefits(),
        ])

        if (!isCancelled) {
          setOverview(overviewData)
          setActiveDepartments(deptsData)
          setActiveBenefits(benefitsData)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar los presupuestos del mes')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadBudgetData()

    return () => {
      isCancelled = true
    }
  }, [selectedPeriod, refreshTrigger])

  const mergedDepartments = useMemo(() => {
    if (!activeDepartments || activeDepartments.length === 0) {
      return overview?.departments || []
    }

    const budgetMap = new Map()
    if (overview?.departments) {
      overview.departments.forEach((dept) => {
        budgetMap.set(dept.departmentId, dept)
      })
    }

    return activeDepartments.map((dept) => {
      if (budgetMap.has(dept.id)) {
        return budgetMap.get(dept.id)
      }
      return {
        id: `unallocated-${dept.id}`,
        departmentId: dept.id,
        departmentName: dept.name,
        period: selectedPeriod,
        allocatedAmount: 0,
        consumedAmount: 0,
        availableAmount: 0,
        usagePercentage: 0,
        benefitReferences: [],
      }
    })
  }, [activeDepartments, overview, selectedPeriod])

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
    overview,
    activeBenefits,
    mergedDepartments,
    isLoading,
    errorMessage,
    changePeriod,
    refetch,
  }
}
