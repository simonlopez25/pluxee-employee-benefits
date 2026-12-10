import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { DashboardHeader } from './DashboardHeader'
import { useAuth } from '../../../context/AuthContext'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mockNavigate,
}))

vi.mock('../../../context/AuthContext', () => ({ useAuth: vi.fn() }))

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({ user: { full_name: 'Elena Navarro', role: 'ADMIN' } })
})

afterEach(() => {
  cleanup()
})

function renderHeader(props = {}) {
  return render(
    <MemoryRouter>
      <DashboardHeader
        selectedPeriod="2026-12-01"
        onPeriodChange={vi.fn()}
        pendingTotalCount={4}
        onExport={vi.fn()}
        {...props}
      />
    </MemoryRouter>
  )
}

describe('DashboardHeader', () => {
  it('saluda por el primer nombre y habla del mes', () => {
    renderHeader()

    expect(screen.getByRole('heading', { name: 'Hola, Elena' })).toBeInTheDocument()
    expect(screen.getByText('Así van los beneficios de la empresa este mes.')).toBeInTheDocument()
  })

  it('usa un saludo genérico si no hay nombre', () => {
    useAuth.mockReturnValue({ user: null })
    renderHeader()

    expect(screen.getByRole('heading', { name: 'Hola, administrador' })).toBeInTheDocument()
  })

  it('el botón de revisar gastos muestra el total y navega a gastos', async () => {
    const user = userEvent.setup()
    renderHeader()

    await user.click(screen.getByRole('button', { name: 'Revisar gastos (4)' }))

    expect(mockNavigate).toHaveBeenCalledWith('/expenses')
  })

  it('el botón de exportar llama al manejador', async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    renderHeader({ onExport })

    await user.click(screen.getByRole('button', { name: 'Exportar CSV' }))

    expect(onExport).toHaveBeenCalledTimes(1)
  })

  it('mientras exporta el botón queda desactivado', () => {
    renderHeader({ isExporting: true })

    expect(screen.getByRole('button', { name: 'Exportando...' })).toBeDisabled()
  })
})
