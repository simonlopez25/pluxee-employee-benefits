import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { ExpenseHistoryTable } from '../../components/organisms/ExpenseHistoryTable/ExpenseHistoryTable'
import { CustomSelect } from '../../components/molecules/CustomSelect/CustomSelect'
import { Badge } from '../../components/atoms/Badge/Badge'
import { Icon } from '../../components/atoms/Icon/Icon'
import { Button } from '../../components/atoms/Button/Button'
import { useExpenseHistory } from '../../hooks/useExpenseHistory'
import { getExpense, getExpenses } from '../../services/expenseService'
import { getExpenseStatus } from '../../utils/expenseStatus'
import { formatCurrency } from '../../utils/format'
import './ExpenseHistoryPage.css'

const RECENT_EXPENSES_LIMIT = 50

function toOption(expense) {
  const expenseDate = expense.expense_date.split('-').reverse().join('/')
  return {
    value: String(expense.id),
    label: `#${expense.id} · ${expense.user_full_name} · ${expense.benefit_name} · ${expenseDate} · ${formatCurrency(expense.amount)}`,
  }
}

export function ExpenseHistoryPage({ expenseId }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const expenseIdState = String(expenseId || searchParams.get('expense_id') || '')

  const [options, setOptions] = useState([])
  const [areOptionsLoading, setAreOptionsLoading] = useState(true)
  const [optionsError, setOptionsError] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailError, setDetailError] = useState(null)
  const [retryTrigger, setRetryTrigger] = useState(0)

  const {
    items: history,
    isLoading: isHistoryLoading,
    errorMessage: historyError,
    refetch,
  } = useExpenseHistory(expenseIdState)

  useEffect(() => {
    let isCancelled = false

    const loadOptions = async () => {
      try {
        const data = await getExpenses({ page: 1, size: RECENT_EXPENSES_LIMIT })
        if (!isCancelled) {
          setOptions((data.items || []).map(toOption))
          setOptionsError(null)
        }
      } catch (error) {
        if (!isCancelled) {
          setOptionsError(error.message || 'No se pudieron cargar los gastos')
        }
      } finally {
        if (!isCancelled) {
          setAreOptionsLoading(false)
        }
      }
    }

    loadOptions()

    return () => {
      isCancelled = true
    }
  }, [retryTrigger])

  useEffect(() => {
    if (!expenseIdState) {
      return undefined
    }

    let isCancelled = false
    const loadDetail = async () => {
      try {
        const data = await getExpense(expenseIdState)
        if (isCancelled) return
        setDetail(data)
        setDetailError(null)
        setOptions((current) =>
          current.some((option) => option.value === String(data.id))
            ? current
            : [toOption(data), ...current]
        )
      } catch (error) {
        if (!isCancelled) {
          setDetail(null)
          setDetailError(
            error.status === 404
              ? `No se encontró el gasto #${expenseIdState}`
              : error.message || 'Error al cargar los datos del gasto'
          )
        }
      }
    }

    loadDetail()

    return () => {
      isCancelled = true
    }
  }, [expenseIdState, retryTrigger])

  const handleExpenseChange = (value) => {
    setDetailError(null)
    setSearchParams(value ? { expense_id: value } : {}, { replace: true })
  }

  const handleRetry = () => {
    setAreOptionsLoading(true)
    setRetryTrigger((prev) => prev + 1)
    refetch()
  }

  const selectedDetail = detail && String(detail.id) === expenseIdState ? detail : null
  const alertMessage = detailError || historyError || optionsError
  const status = selectedDetail ? getExpenseStatus(selectedDetail.status) : null
  const expenseDate = selectedDetail
    ? selectedDetail.expense_date.split('-').reverse().join('/')
    : null

  return (
    <AdminLayout>
      <div className="expenseHistoryPage">
        <header className="expenseHistoryHeader">
          <h1 className="expenseHistoryTitle">Historial de gastos</h1>
          <p className="expenseHistorySubtitle">
            Consulta el historial de cambios de estado de un gasto
          </p>
        </header>

        <div className="expenseHistorySearch">
          <div className="expenseHistorySearchField">
            <label htmlFor="expenseSelect" className="expenseHistorySearchLabel">
              Gasto
            </label>
            <CustomSelect
              id="expenseSelect"
              value={expenseIdState}
              onChange={handleExpenseChange}
              options={options}
              disabled={areOptionsLoading && options.length === 0}
              placeholder={
                areOptionsLoading
                  ? 'Cargando gastos…'
                  : optionsError
                    ? 'No se pudieron cargar los gastos'
                    : options.length === 0
                      ? 'No hay gastos disponibles'
                      : 'Selecciona un gasto…'
              }
            />
            {options.length > 0 && (
              <p className="expenseHistorySearchHint">
                Se muestran los {options.length} gastos más recientes.
              </p>
            )}
          </div>
        </div>

        {alertMessage && (
          <div className="expenseHistoryAlert expenseHistoryAlertError" role="alert">
            <Icon name="close" size={16} className="expenseHistoryAlertIcon" />
            <span className="expenseHistoryAlertText">{alertMessage}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="expenseHistoryRetryButton"
            >
              Reintentar
            </Button>
          </div>
        )}

        {expenseIdState && (
          <div className="expenseHistoryTableWrapper">
            <div className="expenseHistorySummary">
              <div className="expenseHistorySummaryInfo">
                <h2 className="expenseHistoryTableTitle">Historial del gasto #{expenseIdState}</h2>
                {selectedDetail && (
                  <p className="expenseHistorySummaryMeta">
                    <span className="expenseHistorySummaryEmployee">
                      {selectedDetail.user_full_name}
                    </span>
                    <span>
                      {selectedDetail.benefit_name} · {selectedDetail.description} · {expenseDate}
                    </span>
                    <span className="expenseHistorySummaryAmount">
                      {formatCurrency(selectedDetail.amount)}
                    </span>
                  </p>
                )}
                {!selectedDetail && !detailError && (
                  <p className="expenseHistorySummaryMeta">Cargando datos del gasto…</p>
                )}
              </div>
              {selectedDetail && <Badge variant={status.variant}>{status.label}</Badge>}
            </div>

            {isHistoryLoading ? (
              <p className="expenseHistoryLoading" role="status">
                Cargando el historial…
              </p>
            ) : (
              <ExpenseHistoryTable history={history} expenseId={expenseIdState} />
            )}
          </div>
        )}

        {!expenseIdState && (
          <div className="expenseHistoryEmpty">
            <Icon name="info" size={64} className="expenseHistoryEmptyIcon" />
            <h3 className="expenseHistoryEmptyTitle">Selecciona un gasto</h3>
            <p className="expenseHistoryEmptyText">
              Elige un gasto en el desplegable superior para ver sus cambios de estado, o entra
              desde el botón «Ver historial» de la gestión de gastos.
            </p>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
