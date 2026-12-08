import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardDepartments } from './DashboardDepartments'

afterEach(() => {
  cleanup()
})

const items = [
  {
    departmentId: 1,
    departmentName: 'Ventas',
    currency: 'EUR',
    allocatedAmount: 2000,
    consumedAmount: 140,
  },
]

function renderDepartments(props = {}) {
  return render(
    <MemoryRouter>
      <DashboardDepartments items={items} {...props} />
    </MemoryRouter>
  )
}

describe('DashboardDepartments', () => {
  it('muestra cada grupo con lo consumido, lo asignado y su porcentaje', () => {
    renderDepartments()

    expect(screen.getByText('Ventas')).toBeInTheDocument()
    expect(screen.getByText(/140,00.*de 2\.?000,00/)).toBeInTheDocument()
    expect(screen.getByText('7%')).toBeInTheDocument()
  })

  it('enlaza a la página de presupuestos', () => {
    renderDepartments()

    expect(screen.getByRole('link', { name: 'Ver presupuestos' })).toHaveAttribute(
      'href',
      '/budgets'
    )
  })

  it('muestra un mensaje si ningún grupo tiene presupuesto', () => {
    renderDepartments({ items: [] })

    expect(screen.getByText('Ningún grupo tiene presupuesto este mes.')).toBeInTheDocument()
  })
})
