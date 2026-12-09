import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DashboardConsumptionChart } from './DashboardConsumptionChart'

afterEach(() => {
  cleanup()
})

describe('DashboardConsumptionChart', () => {
  it('pinta una barra por beneficio en el orden recibido, con su importe en el tooltip', () => {
    const { container } = render(
      <DashboardConsumptionChart
        items={[
          { benefitId: 1, benefitName: 'Comida', amount: 100 },
          { benefitId: 2, benefitName: 'Transporte', amount: 400 },
        ]}
      />
    )

    const labels = [...container.querySelectorAll('.dashboardChartBarLabel')].map(
      (label) => label.textContent
    )
    expect(labels).toEqual(['Comida', 'Transporte'])
    expect(screen.queryByText('100,00')).not.toBeInTheDocument()
    expect(screen.queryByText('400,00')).not.toBeInTheDocument()
    expect(screen.getByText('total : 100 €')).toBeInTheDocument()
    expect(screen.getByText('total : 400 €')).toBeInTheDocument()
  })

  it('pinta los ticks del eje Y', () => {
    render(
      <DashboardConsumptionChart
        items={[
          { benefitId: 1, benefitName: 'Comida', amount: 100 },
          { benefitId: 2, benefitName: 'Transporte', amount: 400 },
        ]}
      />
    )

    expect(screen.getByText('400')).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument()
  })

  it('la barra con máximo redondo ocupa todo el alto del área de trazado', () => {
    const { container } = render(
      <DashboardConsumptionChart items={[{ benefitId: 1, benefitName: 'Comida', amount: 100 }]} />
    )

    expect(container.querySelector('.dashboardChartBar')).toHaveStyle({ height: '100%' })
  })

  it('muestra un mensaje si no hay consumo', () => {
    render(
      <DashboardConsumptionChart items={[{ benefitId: 1, benefitName: 'Comida', amount: 0 }]} />
    )

    expect(screen.getByText('Sin consumo registrado este mes.')).toBeInTheDocument()
  })

  it('muestra los céntimos en el tooltip cuando el importe no es entero', () => {
    render(
      <DashboardConsumptionChart items={[{ benefitId: 1, benefitName: 'Comida', amount: 62.5 }]} />
    )

    expect(screen.getByText('total : 62,50 €')).toBeInTheDocument()
  })
})
