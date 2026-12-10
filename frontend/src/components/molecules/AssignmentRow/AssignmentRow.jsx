import { useState } from 'react'
import { Badge } from '../../atoms/Badge/Badge'
import { Button } from '../../atoms/Button/Button'
import { formatCurrency } from '../../../utils/format'
import './AssignmentRow.css'

export function AssignmentRow({ row, defaultAmount, isSaving, onSave }) {
  const [amount, setAmount] = useState(row.assigned_amount ?? '')
  const [error, setError] = useState(null)
  const isAssigned = row.status === 'ASSIGNED'
  const isAdjusted = isAssigned && Number(row.assigned_amount) !== Number(defaultAmount)
  const consumedAmount = row.consumed_amount ? Number(row.consumed_amount) : 0

  const validateAmount = (value) => {
    const num = Number(value)
    if (value === '' || Number.isNaN(num)) {
      return 'El importe es obligatorio'
    }
    if (num < 0) {
      return 'El importe no puede ser negativo'
    }
    if (num < consumedAmount) {
      return `El importe no puede ser inferior al saldo consumido (${formatCurrency(consumedAmount)})`
    }
    return null
  }

  const handleChange = (event) => {
    const value = event.target.value
    setAmount(value)
    setError(validateAmount(value))
  }

  const handleSave = () => {
    const validationError = validateAmount(amount)
    if (validationError) {
      setError(validationError)
      return
    }
    onSave(row.assignment_id, amount)
  }

  return (
    <li className="assignmentRow">
      <span className="assignmentRowName">{row.full_name}</span>
      <Badge variant={isAssigned ? 'active' : 'inactive'}>
        {isAssigned ? 'Asignado' : 'Sin asignar'}
      </Badge>
      {isAdjusted && <Badge variant="basic">Ajustado</Badge>}
      {consumedAmount > 0 && (
        <span className="assignmentRowConsumed">Consumido: {formatCurrency(consumedAmount)}</span>
      )}

      {isAssigned && (
        <div className="assignmentRowActions">
          <input
            className="assignmentRowInput"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={handleChange}
            aria-label={`Importe de ${row.full_name}`}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `assignment-${row.assignment_id}-error` : undefined}
          />
          {error && (
            <span
              id={`assignment-${row.assignment_id}-error`}
              className="assignmentRowError"
              role="alert"
            >
              {error}
            </span>
          )}
          <Button size="sm" onClick={handleSave} disabled={isSaving || amount === '' || !!error}>
            Guardar
          </Button>
          {isAdjusted && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSave(row.assignment_id, defaultAmount)}
              disabled={isSaving}
            >
              Restablecer
            </Button>
          )}
        </div>
      )}
    </li>
  )
}
