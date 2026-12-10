import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardKpis } from './DashboardKpis'

afterEach(() => {
  cleanup()
})

const baseProps = {
  hasBudget: true,
  employees: { withPackage: 7, total: 8 },
  budget: { globalAmount: 75000, groupsCount: 4 },
  assigned: { amount: 24360, percentOfBudget: 32.48 },
  consumed: { amount: 817, approvedAmount: 700, pendingAmount: 117, pendingCount: 4 },
}

describe('DashboardKpis', () => {
  it('muestra las cuatro métricas con su formato', () => {
    render(<DashboardKpis {...baseProps} />)

    expect(screen.getByText('7 / 8')).toBeInTheDocument()
    expect(screen.getByText(/75\.000,00/)).toBeInTheDocument()
    expect(screen.getByText('4 grupos')).toBeInTheDocument()
    expect(screen.getByText(/24\.360,00/)).toBeInTheDocument()
    expect(screen.getByText('32,5% del presupuesto · asignación actual')).toBeInTheDocument()
    expect(screen.getByText(/817,00/)).toBeInTheDocument()
    expect(screen.getByText('4 gastos pendientes este mes')).toBeInTheDocument()
  })

  it('usa el singular cuando solo hay un grupo y un gasto pendiente', () => {
    render(
      <DashboardKpis
        {...baseProps}
        budget={{ globalAmount: 1000, groupsCount: 1 }}
        consumed={{ ...baseProps.consumed, pendingCount: 1 }}
      />
    )

    expect(screen.getByText('1 grupo')).toBeInTheDocument()
    expect(screen.getByText('1 gasto pendiente este mes')).toBeInTheDocument()
  })

  it('sin presupuesto global no muestra importe ni porcentaje', () => {
    render(
      <DashboardKpis
        {...baseProps}
        hasBudget={false}
        budget={{ globalAmount: 0, groupsCount: 0 }}
        assigned={{ amount: 24360, percentOfBudget: 0 }}
      />
    )

    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.getByText('Sin presupuesto definido')).toBeInTheDocument()
    expect(screen.queryByText(/del presupuesto/)).not.toBeInTheDocument()
  })
})
