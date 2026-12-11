import { formatDate } from '../../../utils/dates'
import { getExpenseStatus } from '../../../utils/expenseStatus'
import { Badge } from '../../atoms/Badge/Badge'
import { DataTable } from '../../molecules/DataTable/DataTable'
import './ExpenseHistoryTable.css'

const renderStatus = (value) => {
  const status = getExpenseStatus(value)
  return <Badge variant={status.variant}>{status.label}</Badge>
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
      render: renderStatus,
    },
    {
      key: 'new_status',
      header: 'Estado nuevo',
      width: '140px',
      render: renderStatus,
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
