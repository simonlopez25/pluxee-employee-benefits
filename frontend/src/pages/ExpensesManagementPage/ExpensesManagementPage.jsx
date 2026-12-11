import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExpenseRow } from '../../components/molecules/ExpenseRow/ExpenseRow'
import { FilterTabs } from '../../components/molecules/FilterTabs/FilterTabs'
import { Pagination } from '../../components/molecules/Pagination/Pagination'
import { ReceiptViewerModal } from '../../components/organisms/ReceiptViewerModal/ReceiptViewerModal'
import { RejectExpenseModal } from '../../components/organisms/RejectExpenseModal/RejectExpenseModal'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { useAutoDismiss } from '../../hooks/useAutoDismiss'
import { useExpenses } from '../../hooks/useExpenses'
import { approveExpense, rejectExpense } from '../../services/expenseService'
import './ExpensesManagementPage.css'

const STATUS_TABS = [
  { key: 'PENDING', label: 'Pendientes' },
  { key: 'APPROVED', label: 'Aprobados' },
  { key: 'REJECTED', label: 'Rechazados' },
  { key: 'ALL', label: 'Todos' },
]

export function ExpensesManagementPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('PENDING')
  const {
    expenses,
    total,
    page,
    size,
    counts,
    isLoading,
    isRefreshing,
    errorMessage,
    refetch,
    handlePageChange,
  } = useExpenses(activeTab === 'ALL' ? '' : activeTab)
  const [isSaving, setIsSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [expenseToReject, setExpenseToReject] = useState(null)
  const [expenseToView, setExpenseToView] = useState(null)
  useAutoDismiss(successMessage, setSuccessMessage)

  const isBusy = isSaving || isRefreshing

  const totalPages = Math.ceil((total || 0) / (size || 10)) || 1

  const handleApprove = async (expense) => {
    setIsSaving(true)
    setActionError(null)
    try {
      await approveExpense(expense.id)
      setSuccessMessage(`Gasto de ${expense.user_full_name} aprobado`)
      refetch()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleReject = async (expense, reason) => {
    setIsSaving(true)
    setActionError(null)
    try {
      await rejectExpense(expense.id, reason)
      setExpenseToReject(null)
      setSuccessMessage(`Gasto de ${expense.user_full_name} rechazado`)
      refetch()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const closeRejectModal = () => {
    setExpenseToReject(null)
    setActionError(null)
  }

  return (
    <AdminLayout>
      <div className="expensesPage">
        <header>
          <h1 className="expensesPageTitle">Gestión de gastos</h1>
          <p className="expensesPageSubtitle">
            Revisa los gastos de los empleados con su justificante y apruébalos o recházalos.
          </p>
        </header>

        <FilterTabs
          tabs={STATUS_TABS}
          activeFilter={activeTab}
          onFilterChange={setActiveTab}
          counts={counts}
        />

        {successMessage && (
          <p className="expensesPageSuccess" role="status">
            {successMessage}
          </p>
        )}
        {actionError && !expenseToReject && (
          <p className="expensesPageError" role="alert">
            {actionError}
          </p>
        )}
        {isLoading && <p>Cargando gastos...</p>}
        {isRefreshing && !isLoading && (
          <p className="expensesPageRefreshing" role="status">
            Actualizando la lista...
          </p>
        )}
        {errorMessage && <p role="alert">{errorMessage}</p>}
        {!isLoading && !isRefreshing && !errorMessage && expenses.length === 0 && (
          <p>No hay gastos en este estado.</p>
        )}

        <ul className="expensesPageList">
          {expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              isSaving={isBusy}
              onViewReceipt={setExpenseToView}
              onApprove={handleApprove}
              onReject={setExpenseToReject}
              onViewHistory={(expense) => navigate(`/expenses/history?expense_id=${expense.id}`)}
            />
          ))}
        </ul>

        {!isLoading && !errorMessage && totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            size={size}
            total={total}
          />
        )}
      </div>

      {expenseToReject && (
        <RejectExpenseModal
          expense={expenseToReject}
          isSaving={isBusy}
          errorMessage={actionError}
          onClose={closeRejectModal}
          onConfirm={handleReject}
        />
      )}
      {expenseToView && (
        <ReceiptViewerModal expense={expenseToView} onClose={() => setExpenseToView(null)} />
      )}
    </AdminLayout>
  )
}
