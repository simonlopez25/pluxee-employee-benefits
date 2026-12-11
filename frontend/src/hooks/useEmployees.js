import { useCallback, useEffect, useState } from 'react'
import { getUsers } from '../services/userService'
import { getDepartments } from '../services/departmentService'

export function useEmployees(initialPage = 1, initialSize = 20) {
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [total, setTotal] = useState(0)
  const [currentPage, setCurrentPage] = useState(initialPage)
  const [pageSize, setPageSize] = useState(initialSize)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    let isCancelled = false
    const loadEmployees = async () => {
      try {
        const [usersData, departmentsData] = await Promise.all([
          getUsers(currentPage, pageSize),
          getDepartments(),
        ])
        if (!isCancelled) {
          setEmployees(usersData.items || [])
          setTotal(usersData.total || 0)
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
  }, [currentPage, pageSize, refreshTrigger])

  const refetch = useCallback(() => {
    setIsLoading(true)
    setRefreshTrigger((prev) => prev + 1)
  }, [])

  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage)
  }, [])

  const handleSizeChange = useCallback((newSize) => {
    setPageSize(newSize)
    setCurrentPage(1)
  }, [])

  return {
    employees,
    departments,
    total,
    page: currentPage,
    size: pageSize,
    isLoading,
    errorMessage,
    setErrorMessage,
    refetch,
    handlePageChange,
    handleSizeChange,
  }
}
