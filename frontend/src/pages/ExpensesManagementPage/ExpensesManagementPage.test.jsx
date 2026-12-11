import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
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

function makePage(items, extra = {}) {
  return {
    items,
    total: items.length,
    page: 1,
    size: 10,
    counts: { PENDING: 1, APPROVED: 1, REJECTED: 0, ALL: 2 },
    ...extra,
  }
}

function filterByStatus(status) {
  const all = [PENDING_EXPENSE, APPROVED_EXPENSE]
  return status ? all.filter((expense) => expense.status === status) : all
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ExpensesManagementPage />
    </MemoryRouter>
  )
}

function HistoryProbe() {
  const location = useLocation()
  return (
    <p>
      Ruta: {location.pathname}
      {location.search}
    </p>
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({
    user: { id: 1, role: 'ADMIN', fullName: 'Ana Ruiz' },
    isAuthenticated: true,
  })
  getExpenses.mockImplementation(({ status } = {}) =>
    Promise.resolve(makePage(filterByStatus(status)))
  )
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

    expect(await screen.findByText('Lucía García')).toBeInTheDocument()
    expect(await screen.findByText('Carlos Martín')).toBeInTheDocument()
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

  it('muestra un error y no recarga la lista si falla la aprobación', async () => {
    const user = userEvent.setup()
    approveExpense.mockRejectedValue(new Error('No se pudo aprobar el gasto'))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Aprobar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo aprobar el gasto')
    expect(screen.getByText('Lucía García')).toBeInTheDocument()
    expect(getExpenses).toHaveBeenCalledTimes(1)
  })

  it('muestra el error dentro del modal si falla el rechazo', async () => {
    const user = userEvent.setup()
    rejectExpense.mockRejectedValue(new Error('No se pudo rechazar el gasto'))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Rechazar' }))
    await user.type(screen.getByLabelText('Motivo del rechazo'), 'Ticket ilegible')
    await user.click(screen.getAllByRole('button', { name: 'Rechazar' }).at(-1))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo rechazar el gasto')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(rejectExpense).toHaveBeenCalledWith(1, 'Ticket ilegible')
  })

  it('muestra un error si no se puede cargar el justificante', async () => {
    const user = userEvent.setup()
    getExpense.mockRejectedValue(new Error('No se pudo cargar el justificante'))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Ver justificante' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el justificante')
  })

  it('deshabilita las acciones mientras se recarga la lista', async () => {
    const user = userEvent.setup()
    approveExpense.mockResolvedValue({})
    let resolveRefetch
    getExpenses
      .mockResolvedValueOnce(makePage([PENDING_EXPENSE, APPROVED_EXPENSE]))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRefetch = resolve
          })
      )
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByText('Gasto de Lucía García aprobado')).toBeInTheDocument()

    await waitFor(() => expect(resolveRefetch).toBeDefined())
    expect(screen.getAllByRole('button', { name: 'Aprobar' })[0]).toBeDisabled()

    await act(async () => resolveRefetch(makePage([PENDING_EXPENSE, APPROVED_EXPENSE])))

    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Aprobar' })[0]).toBeEnabled())
  })

  it('navega al historial del gasto desde la fila', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/expenses']}>
        <Routes>
          <Route path="/expenses" element={<ExpensesManagementPage />} />
          <Route path="/expenses/history" element={<HistoryProbe />} />
        </Routes>
      </MemoryRouter>
    )

    await user.click(await screen.findByRole('button', { name: 'Ver historial' }))

    expect(await screen.findByText('Ruta: /expenses/history?expense_id=1')).toBeInTheDocument()
  })

  it('muestra la paginación y pide la página seleccionada', async () => {
    const user = userEvent.setup()
    getExpenses.mockImplementation(({ page = 1 } = {}) =>
      Promise.resolve(
        makePage(
          page === 1
            ? [PENDING_EXPENSE]
            : [{ ...PENDING_EXPENSE, id: 9, user_full_name: 'Marta Solís' }],
          {
            total: 15,
            page,
            counts: { PENDING: 2, APPROVED: 1, REJECTED: 0, ALL: 15 },
          }
        )
      )
    )
    renderPage()

    expect(await screen.findByText('Lucía García')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 a 10 de 15 resultados')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Página 2' }))

    expect(await screen.findByText('Marta Solís')).toBeInTheDocument()
    expect(getExpenses).toHaveBeenLastCalledWith({ status: 'PENDING', page: 2, size: 10 })
  })

  it('no muestra paginación cuando todo cabe en una página', async () => {
    renderPage()

    expect(await screen.findByText('Lucía García')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument()
  })
})
