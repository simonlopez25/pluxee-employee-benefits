import { useState } from 'react'
import { Button } from '../../atoms/Button/Button'
import { AssignmentRow } from '../../molecules/AssignmentRow/AssignmentRow.jsx'
import { useAutoDismiss } from '../../../hooks/useAutoDismiss'
import { usePackageAssignments } from '../../../hooks/usePackageAssignments'
import { assignPackage, updateAssignedAmount } from '../../../services/assignmentService'
import { formatCurrency } from '../../../utils/format'
import './AssignmentsPanel.css'

export function AssignmentsPanel({ packageItem }) {
  const { rows, isLoading, errorMessage, refetch } = usePackageAssignments(packageItem.id)
  const [isSaving, setIsSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  useAutoDismiss(successMessage, setSuccessMessage)

  const allAssigned = rows.length > 0 && rows.every((row) => row.status === 'ASSIGNED')

  const handleAssign = async () => {
    setIsSaving(true)
    setActionError(null)
    try {
      const result = await assignPackage(packageItem.id)
      setSuccessMessage(`Paquete asignado a ${result.assigned_count} empleado(s)`)
      refetch()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSave = async (assignmentId, amount) => {
    setIsSaving(true)
    setActionError(null)
    try {
      await updateAssignedAmount(assignmentId, amount)
      setSuccessMessage('Importe actualizado')
      refetch()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="assignmentsPanel">
      <div className="assignmentsPanelHeader">
        <p className="assignmentsPanelInfo">
          Importe del paquete: {formatCurrency(packageItem.default_amount)} por empleado
        </p>
        <Button onClick={handleAssign} disabled={isLoading || isSaving || allAssigned}>
          Asignar a todos
        </Button>
      </div>
      {allAssigned && (
        <p className="assignmentsPanelHint">Todos los empleados ya tienen este paquete.</p>
      )}

      {successMessage && (
        <p className="assignmentsPanelSuccess" role="status">
          {successMessage}
        </p>
      )}
      {actionError && (
        <p className="assignmentsPanelError" role="alert">
          {actionError}
        </p>
      )}
      {isLoading && <p>Cargando empleados...</p>}
      {errorMessage && <p role="alert">{errorMessage}</p>}
      {!isLoading && !errorMessage && rows.length === 0 && (
        <p>Este departamento no tiene empleados activos.</p>
      )}

      <ul className="assignmentsList">
        {rows.map((row) => (
          <AssignmentRow
            key={`${row.user_id}-${row.assigned_amount}`}
            row={row}
            defaultAmount={packageItem.default_amount}
            isSaving={isSaving}
            onSave={handleSave}
          />
        ))}
      </ul>
    </section>
  )
}
