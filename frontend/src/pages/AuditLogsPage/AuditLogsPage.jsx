import { useMemo, useState } from 'react'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { AuditLogsTable } from '../../components/organisms/AuditLogsTable/AuditLogsTable'
import { DataTableFilter } from '../../components/molecules/DataTableFilter/DataTableFilter'
import { Pagination } from '../../components/molecules/Pagination/Pagination'
import { Icon } from '../../components/atoms/Icon/Icon'
import { Button } from '../../components/atoms/Button/Button'
import { useAutoDismiss } from '../../hooks/useAutoDismiss'
import { useAuditLogs } from '../../hooks/useAuditLogs'
import './AuditLogsPage.css'

const ENTITY_TYPES = [
  { value: '', label: 'Todas las entidades' },
  { value: 'User', label: 'Usuario' },
  { value: 'Department', label: 'Departamento' },
  { value: 'GlobalBudget', label: 'Presupuesto global' },
  { value: 'DepartmentBudget', label: 'Presupuesto depto.' },
  { value: 'BenefitBudgetReference', label: 'Referencia beneficio' },
  { value: 'Expense', label: 'Gasto' },
]

const ACTIONS = [
  { value: '', label: 'Todas las acciones' },
  { value: 'CREATE', label: 'Crear' },
  { value: 'UPDATE', label: 'Actualizar' },
  { value: 'DELETE', label: 'Eliminar' },
  { value: 'DEACTIVATE', label: 'Desactivar' },
  { value: 'REACTIVATE', label: 'Reactivar' },
  { value: 'APPROVE', label: 'Aprobar' },
  { value: 'REJECT', label: 'Rechazar' },
]

export function AuditLogsPage() {
  const {
    items,
    total,
    page,
    size,
    errorMessage,
    filters,
    refetch,
    handleFilterChange,
    handlePageChange,
  } = useAuditLogs({
    page: 1,
    size: 20,
  })

  const [successMessage, setSuccessMessage] = useState(null)
  const [showFilters, setShowFilters] = useState(true)

  useAutoDismiss(successMessage, setSuccessMessage)

  const filterOptions = useMemo(
    () => ({
      entity_type: {
        label: 'Entidad',
        type: 'select',
        options: ENTITY_TYPES,
      },
      action: {
        label: 'Acción',
        type: 'select',
        options: ACTIONS,
      },
      actor_id: {
        label: 'ID responsable',
        type: 'text',
        placeholder: 'ID del responsable',
      },
      date_from: {
        label: 'Desde',
        type: 'date',
      },
      date_to: {
        label: 'Hasta',
        type: 'date',
      },
    }),
    []
  )

  const handleFilterSubmit = (newFilters) => {
    const cleaned = {}
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        cleaned[key] = value
      }
    })
    handleFilterChange(cleaned)
  }

  const handleClearFilters = () => {
    handleFilterChange({})
  }

  const handleRetry = () => {
    refetch()
  }

  const totalPages = Math.ceil(total / size) || 1

  return (
    <AdminLayout>
      <div className="auditLogsPage">
        <header className="auditLogsHeader">
          <h1 className="auditLogsTitle">Logs de auditoría</h1>
          <p className="auditLogsSubtitle">Trazabilidad de acciones administrativas</p>
        </header>

        {successMessage && (
          <div className="auditLogsAlert auditLogsAlertSuccess" role="status">
            <Icon name="check" size={16} className="auditLogsAlertIcon" />
            <span className="auditLogsAlertText">{successMessage}</span>
            <button
              type="button"
              className="auditLogsAlertDismiss"
              onClick={() => setSuccessMessage(null)}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="auditLogsAlert auditLogsAlertError" role="alert">
            <Icon name="close" size={16} className="auditLogsAlertIcon" />
            <span className="auditLogsAlertText">{errorMessage}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="auditLogsRetryButton"
            >
              Reintentar
            </Button>
          </div>
        )}

        <div className="auditLogsFiltersSection">
          <button
            type="button"
            className="auditLogsToggleFilters"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Icon name={showFilters ? 'chevronUp' : 'chevronDown'} size={16} />
            <span>Filtros</span>
          </button>

          {showFilters && (
            <DataTableFilter
              filters={filters}
              onFilterChange={handleFilterSubmit}
              onClear={handleClearFilters}
              options={filterOptions}
              layout="horizontal"
            />
          )}
        </div>

        <AuditLogsTable logs={items} />

        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          size={size}
          total={total}
        />
      </div>
    </AdminLayout>
  )
}
