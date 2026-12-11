import { useEffect, useRef } from 'react'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import './DepartmentStatusModal.css'

const MODAL_CONTENT = {
  deactivate: {
    title: 'Desactivar',
    subtitle: 'El departamento no se borra: podrás reactivarlo cuando quieras.',
    icon: 'alert',
    intro: 'Al desactivar',
    consequences: [
      'Dejará de aparecer al dar de alta empleados nuevos.',
      'Sus paquetes, presupuestos y gastos se conservan para auditoría.',
      'Solo se puede desactivar si no tiene empleados activos.',
    ],
    confirmLabel: 'Desactivar',
    confirmVariant: 'danger',
  },
  reactivate: {
    title: 'Reactivar',
    subtitle: 'El departamento volverá a estar disponible en toda la aplicación.',
    icon: 'check',
    intro: 'Al reactivar',
    consequences: [
      'Volverá a aparecer al dar de alta empleados nuevos.',
      'Recuperará sus paquetes y presupuestos tal y como estaban.',
    ],
    confirmLabel: 'Reactivar',
    confirmVariant: 'primary',
  },
}

function DepartmentStatusDialogContent({ department, onClose, onConfirm, isSubmitting, apiError }) {
  const mode = department.isActive ? 'deactivate' : 'reactivate'
  const content = MODAL_CONTENT[mode]
  const containerRef = useRef(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    containerRef.current?.focus()
    return () => {
      previouslyFocused?.focus?.()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="departmentStatusModalContainer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="departmentStatusModalTitle"
    >
      <header className="departmentStatusModalHeader">
        <div>
          <h2 id="departmentStatusModalTitle" className="departmentStatusModalTitle">
            {content.title} {department.name}
          </h2>
          <p className="departmentStatusModalSubtitle">{content.subtitle}</p>
        </div>
        <button
          type="button"
          className="departmentStatusModalCloseButton"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Cerrar"
        >
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="departmentStatusModalBody">
        {apiError && (
          <p className="departmentStatusModalError" role="alert">
            {apiError}
          </p>
        )}
        <div className={`departmentStatusModalNotice departmentStatusModalNotice-${mode}`}>
          <Icon name={content.icon} size={18} />
          <div>
            <p className="departmentStatusModalNoticeText">
              {content.intro} <strong>{department.name}</strong>:
            </p>
            <ul className="departmentStatusModalList">
              {content.consequences.map((consequence) => (
                <li key={consequence}>{consequence}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <footer className="departmentStatusModalFooter">
        <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button
          type="button"
          variant={content.confirmVariant}
          onClick={onConfirm}
          disabled={isSubmitting}
          icon={isSubmitting ? <Icon name="spinner" size={16} /> : null}
        >
          {isSubmitting ? 'Procesando...' : content.confirmLabel}
        </Button>
      </footer>
    </div>
  )
}

export function DepartmentStatusModal({
  department,
  onClose,
  onConfirm,
  isSubmitting = false,
  apiError = null,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && department && !isSubmitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [department, isSubmitting, onClose])

  if (!department) {
    return null
  }

  return (
    <div
      className="departmentStatusModalBackdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose()
      }}
    >
      <DepartmentStatusDialogContent
        department={department}
        onClose={onClose}
        onConfirm={onConfirm}
        isSubmitting={isSubmitting}
        apiError={apiError}
      />
    </div>
  )
}
