import { useState } from 'react'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { useAuth } from '../../context/AuthContext'
import { EmployeeFormModal } from '../../components/organisms/EmployeeFormModal/EmployeeFormModal'
import { DeactivateConfirmModal } from '../../components/organisms/DeactivateConfirmModal/DeactivateConfirmModal'
import { ReactivateConfirmModal } from '../../components/organisms/ReactivateConfirmModal/ReactivateConfirmModal'
import { Pagination } from '../../components/molecules/Pagination/Pagination'
import { createUser, deactivateUser, reactivateUser, updateUser } from '../../services/userService'
import { useAutoDismiss } from '../../hooks/useAutoDismiss'
import { useEmployees } from '../../hooks/useEmployees'
import { EmployeesHeader } from './EmployeesHeader'
import { EmployeesAlerts } from './EmployeesAlerts'
import { EmployeesListHeader } from './EmployeesListHeader'
import { EmployeeTable } from './EmployeeTable'
import { EmployeeCardSkeleton } from './EmployeeCardSkeleton'
import { EmployeesEmptyState } from './EmployeesEmptyState'
import './EmployeesPage.css'

export function EmployeesPage() {
  const { user: currentUser } = useAuth()
  const {
    employees,
    departments,
    total,
    page,
    size,
    isLoading,
    errorMessage,
    setErrorMessage,
    refetch,
    handlePageChange,
  } = useEmployees(1, 10)
  const [successMessage, setSuccessMessage] = useState(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('edit')
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalApiError, setModalApiError] = useState(null)

  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false)
  const [employeeToDeactivate, setEmployeeToDeactivate] = useState(null)
  const [isDeactivating, setIsDeactivating] = useState(false)

  const [isReactivateModalOpen, setIsReactivateModalOpen] = useState(false)
  const [employeeToReactivate, setEmployeeToReactivate] = useState(null)
  const [isReactivating, setIsReactivating] = useState(false)

  useAutoDismiss(successMessage, setSuccessMessage)

  const handleOpenEditModal = (employee) => {
    setEditingEmployee(employee)
    setModalMode('edit')
    setModalApiError(null)
    setIsModalOpen(true)
  }

  const handleOpenCreateModal = () => {
    setEditingEmployee(null)
    setModalMode('create')
    setModalApiError(null)
    setIsModalOpen(true)
  }

  const handleOpenDeactivateModal = (employee) => {
    setEmployeeToDeactivate(employee)
    setIsDeactivateModalOpen(true)
  }

  const handleOpenReactivateModal = (employee) => {
    setEmployeeToReactivate(employee)
    setIsReactivateModalOpen(true)
  }

  const handleCloseModal = () => {
    if (!isSubmitting) {
      setIsModalOpen(false)
      setEditingEmployee(null)
      setModalApiError(null)
    }
  }

  const handleCloseDeactivateModal = () => {
    if (!isDeactivating) {
      setIsDeactivateModalOpen(false)
      setEmployeeToDeactivate(null)
    }
  }

  const handleCloseReactivateModal = () => {
    if (!isReactivating) {
      setIsReactivateModalOpen(false)
      setEmployeeToReactivate(null)
    }
  }

  const handleReactivateConfirm = async () => {
    if (!employeeToReactivate) {
      return
    }
    setIsReactivating(true)
    try {
      await reactivateUser(employeeToReactivate.id)
      setSuccessMessage('Empleado reactivado correctamente')
      setIsReactivateModalOpen(false)
      setEmployeeToReactivate(null)
      refetch()
    } catch (error) {
      setErrorMessage(error.message || 'Error al reactivar al empleado')
    } finally {
      setIsReactivating(false)
    }
  }

  const handleCreateSubmit = async (formData) => {
    setIsSubmitting(true)
    setModalApiError(null)
    try {
      await createUser(formData)
      setSuccessMessage('Empleado dado de alta. Deberá cambiar su contraseña al iniciar sesión')
      setIsModalOpen(false)
      setEditingEmployee(null)
      refetch()
    } catch (error) {
      setModalApiError(error.message || 'Error al dar de alta al empleado')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditSubmit = async (formData) => {
    setIsSubmitting(true)
    setModalApiError(null)
    try {
      await updateUser(editingEmployee.id, formData)
      setSuccessMessage('Empleado actualizado correctamente')
      setIsModalOpen(false)
      setEditingEmployee(null)
      refetch()
    } catch (error) {
      setModalApiError(error.message || 'Error al actualizar el empleado')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeactivateConfirm = async () => {
    if (!employeeToDeactivate) {
      return
    }
    setIsDeactivating(true)
    try {
      await deactivateUser(employeeToDeactivate.id)
      setSuccessMessage('Empleado dado de baja correctamente')
      setIsDeactivateModalOpen(false)
      setEmployeeToDeactivate(null)
      refetch()
    } catch (error) {
      setErrorMessage(error.message || 'Error al dar de baja al empleado')
    } finally {
      setIsDeactivating(false)
    }
  }

  const handleRetry = () => {
    refetch()
  }

  const handleDismissSuccess = () => setSuccessMessage(null)

  const totalPages = Math.ceil((total || 0) / (size || 20)) || 1

  return (
    <AdminLayout>
      <section className="employeesPage">
        <EmployeesHeader onCreate={handleOpenCreateModal} />

        <EmployeesAlerts
          successMessage={successMessage}
          errorMessage={errorMessage}
          onDismissSuccess={handleDismissSuccess}
          onRetry={handleRetry}
        />

        <EmployeesListHeader count={total} />

        {isLoading ? (
          <EmployeeCardSkeleton />
        ) : employees.length > 0 ? (
          <>
            <EmployeeTable
              employees={employees}
              departments={departments}
              currentUserId={currentUser?.id}
              isSubmitting={isSubmitting}
              isDeactivating={isDeactivating}
              isReactivating={isReactivating}
              onEdit={handleOpenEditModal}
              onDeactivate={handleOpenDeactivateModal}
              onReactivate={handleOpenReactivateModal}
            />
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              size={size}
              total={total}
            />
          </>
        ) : errorMessage ? null : (
          <EmployeesEmptyState onCreate={handleOpenCreateModal} />
        )}

        <EmployeeFormModal
          mode={modalMode}
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSubmit={modalMode === 'create' ? handleCreateSubmit : handleEditSubmit}
          initialData={editingEmployee}
          isSubmitting={isSubmitting}
          apiError={modalApiError}
          departments={departments}
        />

        <DeactivateConfirmModal
          isOpen={isDeactivateModalOpen}
          onClose={handleCloseDeactivateModal}
          onConfirm={handleDeactivateConfirm}
          employee={employeeToDeactivate}
          isSubmitting={isDeactivating}
        />

        <ReactivateConfirmModal
          isOpen={isReactivateModalOpen}
          onClose={handleCloseReactivateModal}
          onConfirm={handleReactivateConfirm}
          employee={employeeToReactivate}
          isSubmitting={isReactivating}
        />
      </section>
    </AdminLayout>
  )
}
