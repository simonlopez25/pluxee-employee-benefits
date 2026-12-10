import { formatDate } from '../../../utils/dates'
import { Badge } from '../../atoms/Badge/Badge'
import { DataTable } from '../../molecules/DataTable/DataTable'
import './ExpenseHistoryTable.css'

const STATUS_VARIANTS = {
  PENDING: 'default',
  APPROVED: 'active',
  REJECTED: 'inactive',
}

const STATUS_LABELS = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
}

export function ExpenseHistoryTable({ history, expenseId }) {
  const columns = [
    {
      key: 'created_at',
      header: 'Fecha',
      width: '180px',
      render: (value) => formatDate(value, { includeTime: true }),
    },
    {
      key: 'previous_status',
      header: 'Estado anterior',
      width: '140px',
      render: (value) => (
        <Badge variant={STATUS_VARIANTS[value] || 'default'}>{STATUS_LABELS[value] || value}</Badge>
      ),
    },
    {
      key: 'new_status',
      header: 'Estado nuevo',
      width: '140px',
      render: (value) => (
        <Badge variant={STATUS_VARIANTS[value] || 'default'}>{STATUS_LABELS[value] || value}</Badge>
      ),
    },
    {
      key: 'actor_full_name',
      header: 'Actor',
      width: '180px',
    },
    {
      key: 'reason',
      header: 'Motivo',
      render: (value) =>
        value ? (
          <span className="expenseHistoryReason">{value}</span>
        ) : (
          <span className="expenseHistoryNone">—</span>
        ),
    },
  ]

  return (
    <div className="expenseHistoryTableContainer">
      <DataTable
        columns={columns}
        data={history}
        emptyMessage={`No hay historial disponible para el gasto ${expenseId}`}
        rowKey="id"
      />
    </div>
  )
}
