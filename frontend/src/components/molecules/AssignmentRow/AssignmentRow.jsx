import { useState } from 'react'
import { Badge } from '../../atoms/Badge/Badge'
import { Button } from '../../atoms/Button/Button'
import './AssignmentRow.css'

export function AssignmentRow({ row, defaultAmount, isSaving, onSave }) {
  const [amount, setAmount] = useState(row.assigned_amount ?? '')
  const isAssigned = row.status === 'ASSIGNED'
  const isAdjusted = isAssigned && Number(row.assigned_amount) !== Number(defaultAmount)

  return (
    <li className="assignmentRow">
      <span className="assignmentRowName">{row.full_name}</span>
      <Badge variant={isAssigned ? 'active' : 'inactive'}>
        {isAssigned ? 'Asignado' : 'Sin asignar'}
      </Badge>
      {isAdjusted && <Badge variant="basic">Ajustado</Badge>}

      {isAssigned && (
        <div className="assignmentRowActions">
          <input
            className="assignmentRowInput"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-label={`Importe de ${row.full_name}`}
          />
          <Button
            size="sm"
            onClick={() => onSave(row.assignment_id, amount)}
            disabled={isSaving || amount === ''}
          >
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
