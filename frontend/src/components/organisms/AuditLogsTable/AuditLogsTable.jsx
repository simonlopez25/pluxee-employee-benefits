import { useState } from 'react'
import { formatDate } from '../../../utils/dates'
import { Badge } from '../../atoms/Badge/Badge'
import { Icon } from '../../atoms/Icon/Icon'
import { DataTable } from '../../molecules/DataTable/DataTable'
import { AuditLogDetailModal } from '../AuditLogDetailModal/AuditLogDetailModal'
import './AuditLogsTable.css'

const ACTION_VARIANTS = {
  CREATE: 'active',
  UPDATE: 'default',
  DELETE: 'inactive',
  DEACTIVATE: 'inactive',
  REACTIVATE: 'active',
  APPROVE: 'active',
  REJECT: 'inactive',
}

const ACTION_LABELS = {
  CREATE: 'Crear',
  UPDATE: 'Actualizar',
  DELETE: 'Eliminar',
  DEACTIVATE: 'Desactivar',
  REACTIVATE: 'Reactivar',
  APPROVE: 'Aprobar',
  REJECT: 'Rechazar',
}

const ENTITY_TYPE_LABELS = {
  User: 'Usuario',
  Department: 'Departamento',
  GlobalBudget: 'Presupuesto global',
  DepartmentBudget: 'Presupuesto depto.',
  BenefitBudgetReference: 'Referencia beneficio',
  Expense: 'Gasto',
}

export function AuditLogsTable({ logs }) {
  const [selectedDetail, setSelectedDetail] = useState(null)

  const columns = [
    {
      key: 'created_at',
      header: 'Fecha',
      width: '180px',
      render: (value) => formatDate(value, { includeTime: true }),
    },
    {
      key: 'entity_type',
      header: 'Entidad',
      width: '160px',
      render: (value) => (
        <span className="auditLogsEntityType">{ENTITY_TYPE_LABELS[value] || value}</span>
      ),
    },
    {
      key: 'action',
      header: 'Acción',
      width: '130px',
      render: (value) => (
        <Badge variant={ACTION_VARIANTS[value] || 'default'}>{ACTION_LABELS[value] || value}</Badge>
      ),
    },
    {
      key: 'entity_id',
      header: 'ID Entidad',
      width: '100px',
      render: (value) => <code className="auditLogsEntityId">{value}</code>,
    },
    {
      key: 'actor_full_name',
      header: 'Responsable',
      width: '180px',
    },
    {
      key: 'detail',
      header: 'Detalle',
      render: (value) => (
        <button
          type="button"
          className="auditLogsDetailBtn"
          onClick={() => setSelectedDetail(value)}
        >
          <Icon name="info" size={14} />
          <span>Ver</span>
        </button>
      ),
    },
  ]

  return (
    <div className="auditLogsTableContainer">
      <DataTable
        columns={columns}
        data={logs}
        emptyMessage="No hay logs de auditoría disponibles"
        rowKey="id"
      />
      {selectedDetail && (
        <AuditLogDetailModal detail={selectedDetail} onClose={() => setSelectedDetail(null)} />
      )}
    </div>
  )
}
