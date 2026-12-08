import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardConsumptionChart } from './DashboardConsumptionChart'

afterEach(() => {
  cleanup()
})

describe('DashboardConsumptionChart', () => {
  it('pinta una barra por beneficio, de mayor a menor, con su importe', () => {
    const { container } = render(
      <DashboardConsumptionChart
        items={[
          { benefitId: 1, benefitName: 'Comida', amount: 100 },
          { benefitId: 2, benefitName: 'Transporte', amount: 300 },
        ]}
      />
    )

    const labels = [...container.querySelectorAll('.dashboardChartBarLabel')].map(
      (label) => label.textContent
    )
    expect(labels).toEqual(['Transporte', 'Comida'])
    expect(screen.getByText('300,00')).toBeInTheDocument()
    expect(screen.getByText('100,00')).toBeInTheDocument()
  })

  it('la barra más alta ocupa todo el alto del gráfico', () => {
    const { container } = render(
      <DashboardConsumptionChart items={[{ benefitId: 1, benefitName: 'Comida', amount: 50 }]} />
    )

    expect(container.querySelector('rect')).toHaveAttribute('height', '100')
  })

  it('muestra un mensaje si no hay consumo', () => {
    render(
      <DashboardConsumptionChart items={[{ benefitId: 1, benefitName: 'Comida', amount: 0 }]} />
    )

    expect(screen.getByText('Sin consumo registrado este mes.')).toBeInTheDocument()
  })
})
