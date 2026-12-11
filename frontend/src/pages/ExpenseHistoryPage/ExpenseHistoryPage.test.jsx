import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExpenseHistoryPage } from './ExpenseHistoryPage'
import { getExpense, getExpenses } from '../../services/expenseService'
import { getExpenseHistory } from '../../services/auditService'
import { useAuth } from '../../context/AuthContext'

vi.mock('../../services/expenseService', () => ({
  getExpense: vi.fn(),
  getExpenses: vi.fn(),
  getMyExpenses: vi.fn(),
  createExpense: vi.fn(),
  approveExpense: vi.fn(),
  rejectExpense: vi.fn(),
  getReceipt: vi.fn(),
}))

vi.mock('../../services/auditService', () => ({
  getExpenseHistory: vi.fn(),
  getAuditLogs: vi.fn(),
}))

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }))

const EXPENSE_12 = {
  id: 12,
  user_id: 2,
  user_full_name: 'Lucía García',
  benefit_id: 1,
  benefit_name: 'Comida',
  amount: '12.50',
  expense_date: '2026-11-20',
  description: 'Restaurante La Plaza',
  status: 'APPROVED',
  rejection_reason: null,
  created_at: '2026-11-20T10:00:00Z',
}

const EXPENSE_13 = {
  ...EXPENSE_12,
  id: 13,
  user_full_name: 'Carlos Martín',
  amount: '30.00',
  expense_date: '2026-11-25',
  status: 'PENDING',
}

const HISTORY = [
  {
    id: 101,
    created_at: '2026-11-20T10:17:00Z',
    previous_status: null,
    new_status: 'PENDING',
    actor_full_name: 'Carlos Martín',
    actor_role: 'EMPLOYEE',
    reason: null,
  },
  {
    id: 102,
    created_at: '2026-11-20T10:36:00Z',
    previous_status: 'PENDING',
    new_status: 'APPROVED',
    actor_full_name: 'Ana Ruiz',
    actor_role: 'ADMIN',
    reason: null,
  },
  {
    id: 103,
    created_at: '2026-11-20T11:02:00Z',
    previous_status: 'PENDING',
    new_status: 'REJECTED',
    actor_full_name: 'Ana Ruiz',
    actor_role: 'ADMIN',
    reason: 'Ticket ilegible',
  },
]

function renderPage(url = '/expenses/history') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ExpenseHistoryPage />
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({
    user: { id: 1, role: 'ADMIN', full_name: 'Ana Ruiz' },
    logout: vi.fn(),
    isAuthenticated: true,
  })
  getExpenses.mockResolvedValue({
    items: [EXPENSE_12, EXPENSE_13],
    total: 2,
    page: 1,
    size: 50,
    counts: {},
  })
  getExpense.mockImplementation((id) =>
    Promise.resolve(String(id) === '13' ? EXPENSE_13 : EXPENSE_12)
  )
  getExpenseHistory.mockResolvedValue(HISTORY)
})

afterEach(() => {
  cleanup()
})

describe('ExpenseHistoryPage', () => {
  it('muestra el estado vacío cuando no hay gasto seleccionado', async () => {
    renderPage()

    expect(await screen.findByText('Selecciona un gasto')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Gasto' })).toBeInTheDocument()
    expect(await screen.findByText('Se muestran los 2 gastos más recientes.')).toBeInTheDocument()
    expect(getExpenses).toHaveBeenCalledWith({ page: 1, size: 50 })
    expect(getExpenseHistory).not.toHaveBeenCalled()
  })

  it('precarga el gasto indicado en la URL', async () => {
    renderPage('/expenses/history?expense_id=12')

    expect(await screen.findByText('Historial del gasto #12')).toBeInTheDocument()
    expect(getExpense).toHaveBeenCalledWith('12')
    expect(getExpenseHistory).toHaveBeenCalledWith('12')

    const summary = document.querySelector('.expenseHistorySummary')
    await waitFor(() => expect(summary).toHaveTextContent('Restaurante La Plaza'))
    expect(summary).toHaveTextContent('Lucía García')
    expect(summary).toHaveTextContent('Aprobado')
    expect(summary).toHaveTextContent('12,50 €')

    const table = within(screen.getByRole('table'))
    expect(await table.findAllByText('Ana Ruiz')).toHaveLength(2)
    expect(table.getAllByText(/RRHH/)).toHaveLength(2)
    expect(table.getByText('Registro')).toBeInTheDocument()
    expect(table.getByText('Carlos Martín')).toBeInTheDocument()
    expect(table.getByText(/Empleado/)).toBeInTheDocument()
    expect(table.getByText('Ticket ilegible')).toBeInTheDocument()
  })

  it('cambia de gasto desde el desplegable', async () => {
    const user = userEvent.setup()
    renderPage('/expenses/history?expense_id=12')
    expect(await screen.findByText('Historial del gasto #12')).toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Gasto' }))
    await user.click(await screen.findByRole('option', { name: /#13 · Carlos Martín/ }))

    expect(await screen.findByText('Historial del gasto #13')).toBeInTheDocument()
    expect(getExpense).toHaveBeenLastCalledWith('13')
    expect(getExpenseHistory).toHaveBeenLastCalledWith('13')

    const summary = document.querySelector('.expenseHistorySummary')
    await waitFor(() => expect(summary).toHaveTextContent('Pendiente'))
    expect(summary).toHaveTextContent('Carlos Martín')
  })

  it('informa cuando el gasto no existe', async () => {
    getExpense.mockRejectedValue(Object.assign(new Error('Gasto no encontrado'), { status: 404 }))
    renderPage('/expenses/history?expense_id=999')

    expect(await screen.findByRole('alert')).toHaveTextContent('No se encontró el gasto #999')
    expect(screen.getByText('Historial del gasto #999')).toBeInTheDocument()
  })

  it('permite reintentar si falla la carga del historial', async () => {
    getExpenseHistory.mockRejectedValueOnce(new Error('Error de red'))
    renderPage('/expenses/history?expense_id=12')

    expect(await screen.findByRole('alert')).toHaveTextContent('Error de red')

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await within(screen.getByRole('table')).findAllByText('Ana Ruiz')).toHaveLength(2)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
