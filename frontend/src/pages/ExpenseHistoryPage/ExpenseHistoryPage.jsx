import { useState } from 'react'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { ExpenseHistoryTable } from '../../components/organisms/ExpenseHistoryTable/ExpenseHistoryTable'
import { Icon } from '../../components/atoms/Icon/Icon'
import { Button } from '../../components/atoms/Button/Button'
import { useAutoDismiss } from '../../hooks/useAutoDismiss'
import { useExpenseHistory } from '../../hooks/useExpenseHistory'
import './ExpenseHistoryPage.css'

export function ExpenseHistoryPage({ expenseId }) {
  const [expenseIdState, setExpenseIdState] = useState(expenseId || '')
  const [successMessage, setSuccessMessage] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)

  const { items: history, isLoading, refetch } = useExpenseHistory(expenseIdState)

  useAutoDismiss(successMessage, setSuccessMessage)

  const handleExpenseIdChange = (e) => {
    const value = e.target.value.replace(/\D/g, '')
    setExpenseIdState(value)
  }

  const handleSearch = () => {
    if (!expenseIdState) {
      setErrorMessage('Por favor, ingrese un ID de gasto')
      return
    }
    refetch()
  }

  const handleRetry = () => {
    refetch()
  }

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
            <label htmlFor="expenseIdInput" className="expenseHistorySearchLabel">
              ID del gasto
            </label>
            <div className="expenseHistorySearchInputWrapper">
              <input
                type="text"
                id="expenseIdInput"
                className="expenseHistorySearchInput"
                value={expenseIdState}
                onChange={handleExpenseIdChange}
                placeholder="Ej: 123"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button
                variant="primary"
                onClick={handleSearch}
                disabled={!expenseIdState || isLoading}
                className="expenseHistorySearchBtn"
              >
                <Icon name="search" size={16} />
                <span>Buscar</span>
              </Button>
            </div>
          </div>
        </div>

        {successMessage && (
          <div className="expenseHistoryAlert expenseHistoryAlertSuccess" role="status">
            <Icon name="check" size={16} className="expenseHistoryAlertIcon" />
            <span className="expenseHistoryAlertText">{successMessage}</span>
            <button
              type="button"
              className="expenseHistoryAlertDismiss"
              onClick={() => setSuccessMessage(null)}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="expenseHistoryAlert expenseHistoryAlertError" role="alert">
            <Icon name="close" size={16} className="expenseHistoryAlertIcon" />
            <span className="expenseHistoryAlertText">{errorMessage}</span>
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
            <h2 className="expenseHistoryTableTitle">Historial del gasto #{expenseIdState}</h2>
            <ExpenseHistoryTable history={history} expenseId={expenseIdState} />
          </div>
        )}

        {!expenseIdState && (
          <div className="expenseHistoryEmpty">
            <Icon name="info" size={64} className="expenseHistoryEmptyIcon" />
            <h3 className="expenseHistoryEmptyTitle">Ingrese un ID de gasto</h3>
            <p className="expenseHistoryEmptyText">
              Escriba el ID del gasto en el campo superior y pulse Buscar para ver su historial de
              estados.
            </p>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
