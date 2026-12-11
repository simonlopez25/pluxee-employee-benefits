import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmployeeExpensesPage } from './EmployeeExpensesPage'
import { useMyExpenses } from '../../hooks/useMyExpenses'

vi.mock('../../hooks/useMyExpenses', () => ({
  useMyExpenses: vi.fn(),
}))

const EXPENSES = [
  {
    id: 1,
    benefit_id: 10,
    benefit_name: 'Comida',
    amount: '12.50',
    expense_date: '2026-11-20',
    description: 'Restaurante La Plaza',
    status: 'APPROVED',
    rejection_reason: null,
    created_at: '2026-11-20T13:45:00+00:00',
  },
  {
    id: 2,
    benefit_id: 20,
    benefit_name: 'Transporte',
    amount: '4.00',
    expense_date: '2026-12-01',
    description: 'Abono de transporte',
    status: 'REJECTED',
    rejection_reason: 'Ticket ilegible',
    created_at: '2026-12-01T09:00:00+00:00',
  },
  {
    id: 3,
    benefit_id: 10,
    benefit_name: 'Comida',
    amount: '9.00',
    expense_date: '2026-12-05',
    description: 'Café',
    status: 'PENDING',
    rejection_reason: null,
    created_at: '2026-12-05T08:30:00+00:00',
  },
]

const renderPage = () =>
  render(
    <MemoryRouter>
      <EmployeeExpensesPage />
    </MemoryRouter>
  )

beforeEach(() => {
  vi.resetAllMocks()
  useMyExpenses.mockReturnValue({
    expenses: [],
    total: 0,
    page: 1,
    size: 20,
    error: '',
    loading: false,
    handlePageChange: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe('EmployeeExpensesPage', () => {
  it('pide el historial con los filtros por defecto y el mensaje de error', () => {
    renderPage()

    expect(useMyExpenses).toHaveBeenCalledWith(
      { status: '', dateFrom: '', dateTo: '' },
      'No se pudo cargar tu historial de gastos.'
    )
  })

  it('muestra estado de carga', () => {
    useMyExpenses.mockReturnValue({ expenses: [], error: '', loading: true })
    renderPage()

    expect(screen.getByText(/Cargando tu historial/)).toBeInTheDocument()
  })

  it('muestra el error cuando no se puede cargar el historial', () => {
    useMyExpenses.mockReturnValue({
      expenses: [],
      error: 'No se pudo cargar tu historial de gastos.',
      loading: false,
    })
    renderPage()

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar tu historial de gastos.')
  })

  it('muestra el estado vacío sin filtros', () => {
    renderPage()

    expect(screen.getByText('Todavía no has registrado ningún gasto.')).toBeInTheDocument()
  })

  it('lista los gastos con fecha e importe formateados', () => {
    useMyExpenses.mockReturnValue({ expenses: EXPENSES, error: '', loading: false })
    renderPage()

    expect(screen.getByText('Restaurante La Plaza')).toBeInTheDocument()
    expect(screen.getByText('20/11/2026')).toBeInTheDocument()
    expect(screen.getByText('9,00 €')).toHaveTextContent('9,00 €')
    expect(screen.getByText('Abono de transporte')).toBeInTheDocument()
  })

  it('pinta el badge y el motivo solo en los gastos rechazados', () => {
    useMyExpenses.mockReturnValue({ expenses: EXPENSES, error: '', loading: false })
    renderPage()

    expect(screen.getByText('Rechazado')).toHaveClass('badgeDanger')
    expect(screen.getByText('Aprobado')).toHaveClass('badgeActive')
    expect(screen.getByText('Pendiente')).toHaveClass('badgeBasic')
    expect(screen.getByText('Motivo del rechazo: Ticket ilegible')).toBeInTheDocument()
  })

  it('no muestra motivo de rechazo en gastos aprobados', () => {
    useMyExpenses.mockReturnValue({ expenses: [EXPENSES[0]], error: '', loading: false })
    renderPage()

    expect(screen.queryByText(/Motivo del rechazo/)).not.toBeInTheDocument()
  })

  it('refresca el historial al cambiar el filtro de estado', async () => {
    const user = userEvent.setup()
    useMyExpenses.mockReturnValue({ expenses: EXPENSES, error: '', loading: false })
    renderPage()

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Rechazado' }))

    expect(useMyExpenses.mock.calls.at(-1)[0]).toEqual({
      status: 'REJECTED',
      dateFrom: '',
      dateTo: '',
    })
  })

  it('refresca el historial al cambiar la fecha desde', () => {
    useMyExpenses.mockReturnValue({ expenses: EXPENSES, error: '', loading: false })
    renderPage()

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-01' } })

    expect(useMyExpenses.mock.calls.at(-1)[0]).toEqual({
      status: '',
      dateFrom: '2026-12-01',
      dateTo: '',
    })
  })

  it('limpia los filtros con el botón', async () => {
    const user = userEvent.setup()
    useMyExpenses.mockReturnValue({ expenses: EXPENSES, error: '', loading: false })
    renderPage()

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Pendiente' }))
    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))

    expect(useMyExpenses.mock.calls.at(-1)[0]).toEqual({
      status: '',
      dateFrom: '',
      dateTo: '',
    })
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument()
  })

  it('muestra el estado vacío filtrado y no el genérico', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Aprobado' }))

    expect(screen.getByText('Ningún gasto coincide con los filtros.')).toBeInTheDocument()
  })

  it('muestra la paginación cuando hay más de una página', () => {
    const handlePageChange = vi.fn()
    useMyExpenses.mockReturnValue({
      expenses: EXPENSES,
      total: 45,
      page: 1,
      size: 20,
      error: '',
      loading: false,
      handlePageChange,
    })
    renderPage()

    expect(screen.getByText('Mostrando 1 a 20 de 45 resultados')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página 2' })).toBeInTheDocument()
  })

  it('oculta la paginación cuando todo cabe en una sola página', () => {
    useMyExpenses.mockReturnValue({
      expenses: EXPENSES,
      total: 3,
      page: 1,
      size: 20,
      error: '',
      loading: false,
      handlePageChange: vi.fn(),
    })
    renderPage()

    expect(screen.queryByRole('navigation', { name: 'Paginación' })).not.toBeInTheDocument()
  })

  it('cambia de página al pulsar en la paginación', async () => {
    const user = userEvent.setup()
    const handlePageChange = vi.fn()
    useMyExpenses.mockReturnValue({
      expenses: EXPENSES,
      total: 45,
      page: 1,
      size: 20,
      error: '',
      loading: false,
      handlePageChange,
    })
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Página 2' }))

    expect(handlePageChange).toHaveBeenCalledWith(2)
  })

  it('navega al formulario de nuevo gasto', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/employee/expenses']}>
        <Routes>
          <Route path="/employee/expenses" element={<EmployeeExpensesPage />} />
          <Route path="/employee/expenses/new" element={<p>Nuevo gasto</p>} />
        </Routes>
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: 'Registrar gasto' }))

    expect(await screen.findByText('Nuevo gasto')).toBeInTheDocument()
  })
})
