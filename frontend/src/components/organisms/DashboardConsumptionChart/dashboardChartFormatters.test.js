import { describe, expect, it } from 'vitest'
import { buildChartBars } from './dashboardChartFormatters'

describe('buildChartBars', () => {
  it('ordena de mayor a menor y calcula la altura relativa', () => {
    const bars = buildChartBars([
      { benefitId: 1, benefitName: 'Comida', amount: 100 },
      { benefitId: 2, benefitName: 'Transporte', amount: 400 },
    ])

    expect(bars.map((bar) => bar.benefitName)).toEqual(['Transporte', 'Comida'])
    expect(bars.map((bar) => bar.heightPercent)).toEqual([100, 25])
  })

  it('devuelve una lista vacía si no hay consumo', () => {
    expect(buildChartBars([])).toEqual([])
    expect(buildChartBars([{ benefitId: 1, benefitName: 'Comida', amount: 0 }])).toEqual([])
  })

  it('no falla sin argumentos', () => {
    expect(buildChartBars()).toEqual([])
  })
})
