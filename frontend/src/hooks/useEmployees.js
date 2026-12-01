import { useCallback, useEffect, useState } from 'react'
import { getUsers } from '../services/userService'
import { getDepartments } from '../services/departmentService'

export function useEmployees() {
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadEmployees = async () => {
      try {
        const [usersData, departmentsData] = await Promise.all([
          getUsers(),
          getDepartments(),
        ])
        if (!isCancelled) {
          setEmployees(usersData)
          setDepartments(departmentsData)
          setErrorMessage(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar la plantilla de empleados')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadEmployees()

    return () => {
      isCancelled = true
    }
  }, [refreshTrigger])

  const refetch = useCallback(() => {
    setIsLoading(true)
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  return { employees, departments, isLoading, errorMessage, setErrorMessage, refetch }
}
