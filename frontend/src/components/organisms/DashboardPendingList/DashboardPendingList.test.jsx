import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardPendingList } from './DashboardPendingList'

afterEach(() => {
  cleanup()
})

const items = [
  {
    expenseId: 1,
    description: 'Honest Greens',
    employeeName: 'Lucía Ferrer',
    benefitName: 'Restaurante',
    amount: 38.5,
    expenseDate: '2026-11-12',
  },
]

function renderList(props = {}) {
  return render(
    <MemoryRouter>
      <DashboardPendingList items={items} {...props} />
    </MemoryRouter>
  )
}

describe('DashboardPendingList', () => {
  it('muestra cada gasto pendiente con su detalle, importe y estado', () => {
    renderList()

    expect(screen.getByText('Honest Greens')).toBeInTheDocument()
    expect(screen.getByText('Lucía Ferrer · Restaurante · 12 nov 2026')).toBeInTheDocument()
    expect(screen.getByText(/38,50/)).toBeInTheDocument()
    expect(screen.getByText('pendiente')).toBeInTheDocument()
  })

  it('enlaza a la gestión de gastos', () => {
    renderList()

    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/expenses')
  })

  it('usa el beneficio como título si el gasto no tiene descripción', () => {
    renderList({ items: [{ ...items[0], description: '' }] })

    expect(
      screen.getByText('Restaurante', { selector: '.dashboardPendingName' })
    ).toBeInTheDocument()
  })

  it('muestra un mensaje si no hay pendientes', () => {
    renderList({ items: [] })

    expect(screen.getByText('No hay gastos pendientes de revisar.')).toBeInTheDocument()
  })
})
