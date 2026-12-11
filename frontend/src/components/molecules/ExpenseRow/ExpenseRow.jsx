import { Badge } from '../../atoms/Badge/Badge'
import { Button } from '../../atoms/Button/Button'
import { getExpenseStatus } from '../../../utils/expenseStatus'
import { formatCurrency } from '../../../utils/format'
import './ExpenseRow.css'

export function ExpenseRow({
  expense,
  isSaving,
  onViewReceipt,
  onApprove,
  onReject,
  onViewHistory,
}) {
  const status = getExpenseStatus(expense.status)
  const isPending = expense.status === 'PENDING'
  const expenseDate = expense.expense_date.split('-').reverse().join('/')

  return (
    <li className="expenseRow">
      <div className="expenseRowInfo">
        <span className="expenseRowEmployee">{expense.user_full_name}</span>
        <span className="expenseRowDetail">
          {expense.benefit_name} · {expense.description} · {expenseDate}
        </span>
        {expense.rejection_reason && (
          <span className="expenseRowReason">Motivo: {expense.rejection_reason}</span>
        )}
      </div>

      <span className="expenseRowAmount">{formatCurrency(expense.amount)}</span>
      <Badge variant={status.variant}>{status.label}</Badge>

      <div className="expenseRowActions">
        <Button size="sm" variant="outline" onClick={() => onViewReceipt(expense)}>
          Ver justificante
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onViewHistory?.(expense)}
          disabled={isSaving}
        >
          Ver historial
        </Button>
        {isPending && (
          <>
            <Button size="sm" onClick={() => onApprove(expense)} disabled={isSaving}>
              Aprobar
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => onReject(expense)}
              disabled={isSaving}
            >
              Rechazar
            </Button>
          </>
        )}
      </div>
    </li>
  )
}
