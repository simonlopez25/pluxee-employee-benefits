import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExpenseFormPage } from './ExpenseFormPage'
import { useMyBalance } from '../../hooks/useMyBalance'
import { createExpense } from '../../services/expenseService'
import { ApiError } from '../../services/http'

vi.mock('../../hooks/useMyBalance', () => ({
  useMyBalance: vi.fn(),
}))
vi.mock('../../services/expenseService', () => ({
  createExpense: vi.fn(),
}))

const BALANCE = {
  period: '2026-12-01',
  assigned_total: '150.00',
  approved_total: '0.00',
  pending_total: '0.00',
  consumed_total: '0.00',
  available_total: '150.00',
  by_benefit: [
    { benefit_id: 10, benefit_name: 'Comida', consumed: '0.00', available: '100.00' },
    { benefit_id: 20, benefit_name: 'Transporte', consumed: '0.00', available: '50.00' },
  ],
  packages: [],
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-12-07T10:00:00'))
  useMyBalance.mockReturnValue({ balance: BALANCE, error: null, loading: false })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

describe('ExpenseFormPage', () => {
  it('muestra estado de carga', () => {
    useMyBalance.mockReturnValue({ balance: null, error: null, loading: true })
    render(<ExpenseFormPage />)

    expect(screen.getByText(/Cargando tu saldo/)).toBeInTheDocument()
  })

  it('muestra el error cuando no se puede cargar el saldo', () => {
    useMyBalance.mockReturnValue({
      balance: null,
      error: 'No se pudo cargar tu saldo.',
      loading: false,
    })
    render(<ExpenseFormPage />)

    expect(screen.getByText('No se pudo cargar tu saldo.')).toBeInTheDocument()
  })

  it('muestra errores de validación al enviar vacío', async () => {
    const user = userEvent.setup()
    render(<ExpenseFormPage />)

    await user.click(screen.getByRole('button', { name: /Enviar gasto/i }))

    expect(
      await screen.findByText('Selecciona un beneficio', { selector: '.expense-form__error' })
    ).toBeInTheDocument()
    expect(screen.getByText('El importe debe ser mayor que 0')).toBeInTheDocument()
    expect(screen.getByText('Indica el comercio donde realizaste el gasto')).toBeInTheDocument()
    expect(screen.getByText('Adjunta al menos un justificante')).toBeInTheDocument()
    expect(createExpense).not.toHaveBeenCalled()
  })

  it('registra un gasto y muestra el mensaje de éxito', async () => {
    const user = userEvent.setup()
    createExpense.mockResolvedValue({ id: 7 })
    const { container } = render(<ExpenseFormPage />)

    // Seleccionar beneficio (CustomSelect)
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Comida' }))

    // Rellenar campos
    fireEvent.change(screen.getByLabelText(/Importe/), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-07' } })
    fireEvent.change(screen.getByLabelText('Comercio'), { target: { value: 'Prueba' } })

    // Adjuntar justificante
    const fileInput = container.querySelector('#expenseFiles')
    const file = new File(['ticket'], 'ticket.pdf', { type: 'application/pdf' })
    await user.upload(fileInput, file)

    expect(screen.getByText('ticket.pdf')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Enviar gasto/i }))

    await waitFor(() => {
      expect(createExpense).toHaveBeenCalledTimes(1)
    })

    const payload = createExpense.mock.calls[0][0]
    expect(payload.benefitId).toBe('10')
    expect(payload.amount).toBe('10')
    expect(payload.expenseDate).toBe('2026-12-07')
    expect(payload.description).toBe('Prueba')
    expect(payload.files).toHaveLength(1)
    expect(payload.files[0].name).toBe('ticket.pdf')

    expect(
      await screen.findByText('Gasto registrado. Pendiente de revisión por RR.HH.')
    ).toBeInTheDocument()
    // formulario reseteado
    expect(screen.getByLabelText('Comercio')).toHaveValue('')
  })

  it('muestra el mensaje del backend cuando falla el registro', async () => {
    const user = userEvent.setup()
    createExpense.mockRejectedValue(
      new ApiError('insufficient_balance', 'No tienes saldo suficiente.', 409)
    )
    const { container } = render(<ExpenseFormPage />)

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'Comida' }))
    fireEvent.change(screen.getByLabelText(/Importe/), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-07' } })
    fireEvent.change(screen.getByLabelText('Comercio'), { target: { value: 'Prueba' } })
    const fileInput = container.querySelector('#expenseFiles')
    await user.upload(fileInput, new File(['ticket'], 'ticket.pdf', { type: 'application/pdf' }))

    await user.click(screen.getByRole('button', { name: /Enviar gasto/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes saldo suficiente.')
  })
})
