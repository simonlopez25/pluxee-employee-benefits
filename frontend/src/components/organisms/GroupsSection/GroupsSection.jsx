import { useState } from 'react'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import { DepartmentCard } from '../../molecules/DepartmentCard/DepartmentCard'
import { DepartmentFormModal } from '../DepartmentFormModal/DepartmentFormModal'
import { DepartmentStatusModal } from '../DepartmentStatusModal/DepartmentStatusModal'
import { createDepartment, updateDepartment } from '../../../services/departmentService'
import { useAutoDismiss } from '../../../hooks/useAutoDismiss'
import { useDepartmentStatus } from '../../../hooks/useDepartmentStatus'
import { useDepartments } from '../../../hooks/useDepartments'
import './GroupsSection.css'

export function GroupsSection() {
  const { departments, isLoading, errorMessage, refetch } = useDepartments()
  const [successMessage, setSuccessMessage] = useState(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalApiError, setModalApiError] = useState(null)

  const {
    targetDepartment,
    isChangingStatus,
    statusError,
    openStatusModal,
    closeStatusModal,
    confirmStatusChange,
  } = useDepartmentStatus({
    onSuccess: (message) => {
      setSuccessMessage(message)
      refetch()
    },
  })

  useAutoDismiss(successMessage, setSuccessMessage)

  const handleOpenCreateModal = () => {
    setEditingDepartment(null)
    setModalApiError(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (department) => {
    setEditingDepartment(department)
    setModalApiError(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    if (!isSubmitting) {
      setIsModalOpen(false)
      setEditingDepartment(null)
      setModalApiError(null)
    }
  }

  const handleModalSubmit = async (formData) => {
    setIsSubmitting(true)
    setModalApiError(null)
    try {
      if (editingDepartment) {
        await updateDepartment(editingDepartment.id, formData)
        setSuccessMessage('Departamento actualizado correctamente')
      } else {
        await createDepartment(formData)
        setSuccessMessage('Departamento creado con éxito')
      }
      setIsModalOpen(false)
      setEditingDepartment(null)
      refetch()
    } catch (error) {
      setModalApiError(error.message || 'Error al guardar el departamento')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRetry = () => {
    refetch()
  }

  return (
    <section className="groupsSection">
      <header className="groupsHeader">
        <div className="groupsHeaderContent">
          <h1 className="groupsTitle">Departamentos</h1>
          <p className="groupsSubtitle">
            Organiza la plantilla por departamentos para asignar paquetes y presupuestos.
          </p>
        </div>

        <div className="groupsHeaderActions">
          <Button
            variant="secondary"
            size="md"
            onClick={handleOpenCreateModal}
            icon={<Icon name="plus" size={18} />}
          >
            Nuevo departamento
          </Button>
        </div>
      </header>

      {successMessage && (
        <div className="groupsAlertSuccess" role="status">
          <span className="groupsAlertIcon">
            <Icon name="check" size={16} />
          </span>
          <span className="groupsAlertText">{successMessage}</span>
          <button
            type="button"
            className="groupsAlertDismiss"
            onClick={() => setSuccessMessage(null)}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="groupsAlertError" role="alert">
          <span className="groupsAlertIcon">
            <Icon name="close" size={16} />
          </span>
          <span className="groupsAlertText">{errorMessage}</span>
          <Button variant="outline" size="sm" onClick={handleRetry} className="groupsRetryButton">
            Reintentar
          </Button>
        </div>
      )}

      {!isLoading && departments.length > 0 && (
        <div className="groupsListHeader">
          <span className="groupsCountBadge">
            {departments.length} {departments.length === 1 ? 'departamento' : 'departamentos'}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="groupsLoadingGrid">
          {[1, 2, 3].map((skeletonId) => (
            <div key={skeletonId} className="groupsCardSkeleton">
              <div className="groupsSkeletonHeader">
                <div className="groupsSkeletonTitle" />
                <div className="groupsSkeletonBadge" />
              </div>
            </div>
          ))}
        </div>
      ) : departments.length > 0 ? (
        <div className="groupsGrid">
          {departments.map((department) => (
            <DepartmentCard
              key={department.id}
              department={department}
              onEdit={handleOpenEditModal}
              onToggleStatus={openStatusModal}
            />
          ))}
        </div>
      ) : errorMessage ? null : (
        <div className="groupsEmptyState">
          <div className="groupsEmptyIconWrapper">
            <Icon name="groups" size={32} />
          </div>
          <h3 className="groupsEmptyTitle">No hay departamentos registrados</h3>
          <p className="groupsEmptySubtitle">
            Empieza creando el primer departamento para estructurar la plantilla.
          </p>
          <Button
            variant="secondary"
            size="md"
            onClick={handleOpenCreateModal}
            icon={<Icon name="plus" size={16} />}
          >
            Nuevo departamento
          </Button>
        </div>
      )}

      <DepartmentFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleModalSubmit}
        initialData={editingDepartment}
        isSubmitting={isSubmitting}
        apiError={modalApiError}
      />

      <DepartmentStatusModal
        department={targetDepartment}
        onClose={closeStatusModal}
        onConfirm={confirmStatusChange}
        isSubmitting={isChangingStatus}
        apiError={statusError}
      />
    </section>
  )
}
