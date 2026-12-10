import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExpensesManagementPage } from './ExpensesManagementPage'
import { useAuth } from '../../context/AuthContext'
import {
  approveExpense,
  getExpense,
  getExpenses,
  getReceipt,
  rejectExpense,
} from '../../services/expenseService'

vi.mock('../../services/expenseService', () => ({
  getExpenses: vi.fn(),
  getExpense: vi.fn(),
  approveExpense: vi.fn(),
  rejectExpense: vi.fn(),
  getReceipt: vi.fn(),
}))

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }))

const PENDING_EXPENSE = {
  id: 1,
  user_full_name: 'Lucía García',
  benefit_name: 'Comida',
  description: 'Restaurante La Plaza',
  expense_date: '2026-12-03',
  amount: '12.50',
  status: 'PENDING',
  rejection_reason: null,
}
const APPROVED_EXPENSE = {
  ...PENDING_EXPENSE,
  id: 2,
  user_full_name: 'Carlos Martín',
  status: 'APPROVED',
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ExpensesManagementPage />
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({
    user: { id: 1, role: 'ADMIN', fullName: 'Ana Ruiz' },
    isAuthenticated: true,
  })
  getExpenses.mockResolvedValue([PENDING_EXPENSE, APPROVED_EXPENSE])
  URL.createObjectURL = vi.fn(() => 'blob:ticket')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  cleanup()
})

describe('ExpensesManagementPage', () => {
  it('muestra por defecto solo los gastos pendientes', async () => {
    renderPage()

    expect(await screen.findByText('Lucía García')).toBeInTheDocument()
    expect(screen.getByText(/03\/12\/2026/)).toBeInTheDocument()
    expect(screen.queryByText('Carlos Martín')).not.toBeInTheDocument()
  })

  it('muestra todos los gastos en la pestaña Todos', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /Todos/ }))

    expect(screen.getByText('Lucía García')).toBeInTheDocument()
    expect(screen.getByText('Carlos Martín')).toBeInTheDocument()
  })

  it('aprueba un gasto y recarga la lista', async () => {
    const user = userEvent.setup()
    approveExpense.mockResolvedValue({})
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Aprobar' }))

    expect(approveExpense).toHaveBeenCalledWith(1)
    expect(await screen.findByText('Gasto de Lucía García aprobado')).toBeInTheDocument()
    expect(getExpenses).toHaveBeenCalledTimes(2)
  })

  it('exige un motivo para rechazar y lo envía', async () => {
    const user = userEvent.setup()
    rejectExpense.mockResolvedValue({})
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Rechazar' }))
    const dialog = screen.getByRole('dialog')
    const confirmButton = screen.getAllByRole('button', { name: 'Rechazar' }).at(-1)
    expect(confirmButton).toBeDisabled()

    await user.type(screen.getByLabelText('Motivo del rechazo'), 'Ticket ilegible')
    await user.click(confirmButton)

    expect(rejectExpense).toHaveBeenCalledWith(1, 'Ticket ilegible')
    expect(dialog).not.toBeInTheDocument()
  })

  it('cierra la ventana de rechazo con Escape sin rechazar', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Rechazar' }))
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(rejectExpense).not.toHaveBeenCalled()
  })

  it('muestra el justificante del gasto', async () => {
    const user = userEvent.setup()
    getExpense.mockResolvedValue({
      ...PENDING_EXPENSE,
      attachments: [{ id: 7, original_name: 'ticket.png', mime_type: 'image/png' }],
    })
    getReceipt.mockResolvedValue(new Blob(['png']))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Ver justificante' }))

    expect(await screen.findByAltText('ticket.png')).toHaveAttribute('src', 'blob:ticket')
    expect(getReceipt).toHaveBeenCalledWith(1, 7)
  })
})
