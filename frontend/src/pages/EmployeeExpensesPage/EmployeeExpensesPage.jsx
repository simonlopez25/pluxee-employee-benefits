import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../../components/atoms/Badge/Badge'
import { Button } from '../../components/atoms/Button/Button'
import { CustomSelect } from '../../components/molecules/CustomSelect/CustomSelect'
import { Pagination } from '../../components/molecules/Pagination/Pagination'
import { useMyExpenses } from '../../hooks/useMyExpenses'
import { EXPENSE_STATUS_OPTIONS, getExpenseStatus } from '../../utils/expenseStatus'
import './EmployeeExpensesPage.css'

const formatEuros = (value) =>
  `${Number(value).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`

const formatFecha = (isoDate) => {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

export function EmployeeExpensesPage() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { expenses, total, page, size, error, loading, handlePageChange } = useMyExpenses(
    { status, dateFrom, dateTo },
    'No se pudo cargar tu historial de gastos.'
  )

  const totalPages = Math.ceil((total || 0) / (size || 20)) || 1

  const hasFilters = Boolean(status || dateFrom || dateTo)

  const clearFilters = () => {
    setStatus('')
    setDateFrom('')
    setDateTo('')
  }

  return (
    <div className="employee-expenses">
      <div className="employee-expenses__inner">
        <header className="employee-expenses__header">
          <div>
            <h1>Historial de gastos</h1>
            <p className="employee-expenses__subtitle">
              Consulta el estado de tus gastos registrados.
            </p>
          </div>
          <Button onClick={() => navigate('/employee/expenses/new')}>Registrar gasto</Button>
        </header>

        <div className="employee-expenses__filters">
          <div className="employee-expenses__field">
            <label className="employee-expenses__label" htmlFor="historyStatus">
              Estado
            </label>
            <CustomSelect
              id="historyStatus"
              value={status}
              onChange={setStatus}
              options={EXPENSE_STATUS_OPTIONS}
              placeholder="Todos"
            />
          </div>

          <div className="employee-expenses__field">
            <label className="employee-expenses__label" htmlFor="historyFrom">
              Desde
            </label>
            <input
              id="historyFrom"
              type="date"
              className="employee-expenses__input"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => setDateFrom(event.target.value)}
            />
          </div>

          <div className="employee-expenses__field">
            <label className="employee-expenses__label" htmlFor="historyTo">
              Hasta
            </label>
            <input
              id="historyTo"
              type="date"
              className="employee-expenses__input"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => setDateTo(event.target.value)}
            />
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Limpiar filtros
            </Button>
          )}
        </div>

        <div className="employee-expenses__list">
          {loading && <p className="employee-expenses__state">Cargando tu historial…</p>}
          {error && (
            <p className="employee-expenses__state employee-expenses__state--error" role="alert">
              {error}
            </p>
          )}
          {!loading && !error && expenses.length === 0 && (
            <p className="employee-expenses__state">
              {hasFilters
                ? 'Ningún gasto coincide con los filtros.'
                : 'Todavía no has registrado ningún gasto.'}
            </p>
          )}
          {!loading &&
            !error &&
            expenses.map((expense) => {
              const badge = getExpenseStatus(expense.status)
              return (
                <article key={expense.id} className="employee-expenses__card">
                  <div className="employee-expenses__card-head">
                    <div>
                      <h2>{expense.benefit_name}</h2>
                      <p className="employee-expenses__date">{formatFecha(expense.expense_date)}</p>
                    </div>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  <p className="employee-expenses__description">{expense.description}</p>
                  {expense.status === 'REJECTED' && expense.rejection_reason && (
                    <p className="employee-expenses__reason">
                      Motivo del rechazo: {expense.rejection_reason}
                    </p>
                  )}
                  <p className="employee-expenses__amount">{formatEuros(expense.amount)}</p>
                </article>
              )
            })}
        </div>

        {!loading && !error && expenses.length > 0 && totalPages > 1 && (
          <div className="employee-expenses__pagination">
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              size={size}
              total={total}
            />
          </div>
        )}
      </div>
    </div>
  )
}
