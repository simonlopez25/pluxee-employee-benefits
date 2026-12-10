import { describe, expect, it } from 'vitest'
import { buildAxisTicks, buildChartBars } from './dashboardChartFormatters'

describe('buildChartBars', () => {
  it('mantiene el orden de entrada y calcula la altura sobre el máximo del eje', () => {
    const bars = buildChartBars([
      { benefitId: 1, benefitName: 'Comida', amount: 100 },
      { benefitId: 2, benefitName: 'Transporte', amount: 400 },
    ])

    expect(bars.map((bar) => bar.benefitName)).toEqual(['Comida', 'Transporte'])
    expect(bars.map((bar) => bar.heightPercent)).toEqual([25, 100])
  })

  it('devuelve una lista vacía si no hay consumo', () => {
    expect(buildChartBars([])).toEqual([])
    expect(buildChartBars([{ benefitId: 1, benefitName: 'Comida', amount: 0 }])).toEqual([])
  })

  it('no falla sin argumentos', () => {
    expect(buildChartBars()).toEqual([])
  })
})

describe('buildAxisTicks', () => {
  it('devuelve 5 ticks de arriba abajo', () => {
    const ticks = buildAxisTicks([
      { benefitId: 1, benefitName: 'Comida', amount: 100 },
      { benefitId: 2, benefitName: 'Transporte', amount: 400 },
    ])

    expect(ticks).toEqual([400, 300, 200, 100, 0])
  })

  it('redondea el máximo a un número amable', () => {
    expect(buildAxisTicks([{ benefitId: 1, benefitName: 'Transporte', amount: 122 }])).toEqual([
      160, 120, 80, 40, 0,
    ])
  })

  it('devuelve una lista vacía si no hay consumo', () => {
    expect(buildAxisTicks([])).toEqual([])
    expect(buildAxisTicks([{ benefitId: 1, benefitName: 'Comida', amount: 0 }])).toEqual([])
  })
})
