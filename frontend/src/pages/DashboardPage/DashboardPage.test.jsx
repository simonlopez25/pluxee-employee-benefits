import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DashboardPage } from './DashboardPage'
import { useAuth } from '../../context/AuthContext'
import { saveBlob } from '../../utils/download'

const mockGetDashboard = vi.fn()
const mockDownloadExpensesCsv = vi.fn()

vi.mock('../../services/dashboardService', () => ({
  getDashboard: (...args) => mockGetDashboard(...args),
  downloadExpensesCsv: (...args) => mockDownloadExpensesCsv(...args),
}))

vi.mock('../../utils/download', () => ({ saveBlob: vi.fn() }))

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }))

const sampleDashboard = {
  period: '2026-12-01',
  hasBudget: true,
  employees: { withPackage: 7, total: 8 },
  budget: { globalAmount: 75000, groupsCount: 4 },
  departments: [
    {
      departmentId: 1,
      departmentName: 'Ventas',
      currency: 'EUR',
      allocatedAmount: 2000,
      consumedAmount: 140,
    },
  ],
  assigned: { amount: 24360, percentOfBudget: 32.48 },
  consumed: { amount: 817, approvedAmount: 700, pendingAmount: 117, pendingCount: 4 },
  byBenefit: [{ benefitId: 1, benefitName: 'Comida', amount: 500 }],
  pending: [
    {
      expenseId: 1,
      description: 'Honest Greens',
      employeeName: 'Lucía Ferrer',
      benefitName: 'Restaurante',
      amount: 38.5,
      expenseDate: '2026-11-12',
    },
  ],
  pendingTotalCount: 4,
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({
    user: { id: 1, role: 'ADMIN', full_name: 'Elena Navarro' },
    isAuthenticated: true,
  })
  mockGetDashboard.mockResolvedValue(sampleDashboard)
})

afterEach(() => {
  cleanup()
})

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <DashboardPage />
    </MemoryRouter>
  )
}

describe('DashboardPage', () => {
  it('muestra esqueletos mientras carga', () => {
    mockGetDashboard.mockReturnValue(new Promise(() => {}))
    const { container } = renderPage()

    expect(container.querySelector('.dashboardSkeleton')).toBeInTheDocument()
  })

  it('saluda por el nombre del administrador', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Hola, Elena' })).toBeInTheDocument()
  })

  it('renderiza las tarjetas con las métricas formateadas', async () => {
    renderPage()

    await waitFor(() => expect(screen.getByText(/75\.000,00/)).toBeInTheDocument())

    expect(screen.getByText('7 / 8')).toBeInTheDocument()
    expect(screen.getByText(/24\.360,00/)).toBeInTheDocument()
    expect(screen.getByText(/817,00/)).toBeInTheDocument()
    expect(screen.getByText('4 grupos')).toBeInTheDocument()
    expect(screen.getByText('32,5% del presupuesto · asignación actual')).toBeInTheDocument()
    expect(screen.getByText('4 gastos pendientes este mes')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Revisar gastos (4)' })).toBeInTheDocument()
  })

  it('muestra la lista de pendientes y el enlace a gestión de gastos', async () => {
    renderPage()

    expect(await screen.findByText('Honest Greens')).toBeInTheDocument()
    expect(screen.getByText('Lucía Ferrer · Restaurante · 12 nov 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver todos' })).toBeInTheDocument()
  })

  it('muestra el presupuesto por grupo', async () => {
    renderPage()

    expect(await screen.findByText('Ventas')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver presupuestos' })).toBeInTheDocument()
  })

  it('avisa cuando el mes no tiene presupuesto global', async () => {
    mockGetDashboard.mockResolvedValue({
      ...sampleDashboard,
      hasBudget: false,
      budget: { globalAmount: 0, groupsCount: 0 },
      departments: [],
    })
    renderPage()

    const notice = await screen.findByRole('status')
    expect(notice).toHaveTextContent('Este mes no tiene presupuesto global definido.')
    expect(screen.getByRole('link', { name: 'Ir a presupuestos' })).toBeInTheDocument()
  })

  it('muestra alerta de error con botón de reintento', async () => {
    mockGetDashboard.mockRejectedValue(new Error('No se han podido cargar las métricas'))
    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No se han podido cargar las métricas')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })

  it('exporta el CSV del mes seleccionado', async () => {
    const user = userEvent.setup()
    const blob = new Blob(['id;importe'])
    mockDownloadExpensesCsv.mockResolvedValue(blob)
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Exportar CSV' }))

    await waitFor(() =>
      expect(mockDownloadExpensesCsv).toHaveBeenCalledWith(
        expect.stringMatching(/^\d{4}-\d{2}-01$/)
      )
    )
    await waitFor(() =>
      expect(saveBlob).toHaveBeenCalledWith(blob, expect.stringMatching(/\.csv$/))
    )
  })

  it('muestra una alerta si falla la exportación', async () => {
    const user = userEvent.setup()
    mockDownloadExpensesCsv.mockRejectedValue(new Error('No se ha podido exportar'))
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Exportar CSV' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido exportar')
  })
})
