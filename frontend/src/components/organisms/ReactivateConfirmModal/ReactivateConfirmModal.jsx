import { useEffect } from 'react'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import './ReactivateConfirmModal.css'

function ReactivateConfirmDialogContent({ onClose, onConfirm, employee, isSubmitting }) {
  const employeeName = employee?.fullName || 'este empleado'

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  if (!employee) {
    return null
  }

  return (
    <div
      className="reactivateModalContainer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reactivateModalTitle"
    >
      <header className="reactivateModalHeader">
        <div className="reactivateModalHeaderInfo">
          <h2 id="reactivateModalTitle" className="reactivateModalTitle">
            Reactivar a {employeeName}
          </h2>
          <p className="reactivateModalSubtitle">
            Recuperará el acceso a la plataforma de forma inmediata.
          </p>
        </div>
        <button
          type="button"
          className="reactivateModalCloseButton"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Cerrar"
        >
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="reactivateModalBody">
        <div className="reactivateModalAlert" role="alert">
          <span className="reactivateModalAlertIcon">
            <Icon name="check" size={18} />
          </span>
          <div className="reactivateModalAlertContent">
            <p className="reactivateModalAlertText">
              Al reactivar a <strong>{employeeName}</strong>:
            </p>
            <ul className="reactivateModalAlertList">
              <li>
                Volverá a tener <strong>acceso inmediato</strong> a la plataforma.
              </li>
              <li>
                La <strong>fecha de baja se limpiará</strong> para trazabilidad.
              </li>
              <li>
                Sus gastos y asignaciones históricas <strong>seguirán visibles</strong>
                para auditoría (no se borra ningún registro).
              </li>
            </ul>
          </div>
        </div>
      </div>

      <footer className="reactivateModalFooter">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={onConfirm}
          disabled={isSubmitting}
          icon={isSubmitting ? <Icon name="spinner" size={16} /> : null}
        >
          {isSubmitting ? 'Procesando...' : 'Reactivar'}
        </Button>
      </footer>
    </div>
  )
}

export function ReactivateConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  employee,
  isSubmitting = false,
}) {
  if (!isOpen) {
    return null
  }

  return (
    <div
      className="reactivateModalBackdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <ReactivateConfirmDialogContent
        onClose={onClose}
        onConfirm={onConfirm}
        employee={employee}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
