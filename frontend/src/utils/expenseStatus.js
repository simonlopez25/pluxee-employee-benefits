export const EXPENSE_STATUS_BADGE = {
  PENDING: { label: 'Pendiente', variant: 'basic' },
  APPROVED: { label: 'Aprobado', variant: 'active' },
  REJECTED: { label: 'Rechazado', variant: 'danger' },
}

export const EXPENSE_STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  ...Object.entries(EXPENSE_STATUS_BADGE).map(([value, status]) => ({
    value,
    label: status.label,
  })),
]

export function getExpenseStatus(status) {
  return EXPENSE_STATUS_BADGE[status] ?? { label: status, variant: 'default' }
}
