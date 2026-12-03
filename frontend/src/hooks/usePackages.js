import { useEffect, useState } from 'react'
import { getDepartments } from '../services/departmentService'
import { getPackages } from '../services/packageService'

export function usePackages() {
  const [packages, setPackages] = useState([])
  const [departments, setDepartments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)

  useEffect(() => {
    let isCancelled = false
    const loadData = async () => {
      try {
        const [packagesData, departmentsData] = await Promise.all([
          getPackages(),
          getDepartments({ isActive: true }),
        ])
        if (!isCancelled) {
          setPackages(packagesData.filter((item) => item.is_active))
          setDepartments(departmentsData)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar los paquetes')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadData()

    return () => {
      isCancelled = true
    }
  }, [])

  return { packages, departments, isLoading, errorMessage }
}
