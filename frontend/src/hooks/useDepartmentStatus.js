import { useCallback, useState } from 'react'
import { deactivateDepartment, reactivateDepartment } from '../services/departmentService'

export function useDepartmentStatus({ onSuccess }) {
  const [targetDepartment, setTargetDepartment] = useState(null)
  const [isChangingStatus, setIsChangingStatus] = useState(false)
  const [statusError, setStatusError] = useState(null)

  const openStatusModal = useCallback((department) => {
    setStatusError(null)
    setTargetDepartment(department)
  }, [])

  const closeStatusModal = useCallback(() => {
    if (!isChangingStatus) {
      setTargetDepartment(null)
      setStatusError(null)
    }
  }, [isChangingStatus])

  const confirmStatusChange = async () => {
    if (!targetDepartment) return

    setIsChangingStatus(true)
    setStatusError(null)
    try {
      if (targetDepartment.isActive) {
        await deactivateDepartment(targetDepartment.id)
        onSuccess(`Departamento "${targetDepartment.name}" desactivado`)
      } else {
        await reactivateDepartment(targetDepartment.id)
        onSuccess(`Departamento "${targetDepartment.name}" reactivado`)
      }
      setTargetDepartment(null)
    } catch (error) {
      setStatusError(error.message || 'No se pudo cambiar el estado del departamento')
    } finally {
      setIsChangingStatus(false)
    }
  }

  return {
    targetDepartment,
    isChangingStatus,
    statusError,
    openStatusModal,
    closeStatusModal,
    confirmStatusChange,
  }
}
