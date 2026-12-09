import { formatCurrency } from '../../../utils/format'
import { buildAxisTicks, buildChartBars } from './dashboardChartFormatters'
import './DashboardConsumptionChart.css'

const formatTick = (value) =>
  Number.isInteger(value)
    ? String(value)
    : value.toLocaleString('es-ES', { maximumFractionDigits: 1 })

const formatWholeAmount = (amount) =>
  formatCurrency(amount, { minimumFractionDigits: 0, maximumFractionDigits: 0 })

export function DashboardConsumptionChart({ items = [] }) {
  const bars = buildChartBars(items)
  const ticks = buildAxisTicks(items)

  return (
    <section className="dashboardChart" aria-label="Consumo por categoría">
      <div className="dashboardChartHeader">
        <h2 className="dashboardChartTitle">Consumo por categoría</h2>
      </div>

      {bars.length === 0 ? (
        <p className="dashboardChartEmpty">Sin consumo registrado este mes.</p>
      ) : (
        <div className="dashboardChartBody">
          <div className="dashboardChartAxis" aria-hidden="true">
            {ticks.map((tick) => (
              <span key={tick} className="dashboardChartTick">
                {formatTick(tick)}
              </span>
            ))}
          </div>

          <div className="dashboardChartPlot">
            <ul className="dashboardChartBars">
              {bars.map((bar) => (
                <li key={bar.benefitId} className="dashboardChartBarItem">
                  <div className="dashboardChartBarArea">
                    <span className="dashboardChartBarHighlight" aria-hidden="true" />
                    <div
                      className="dashboardChartBar"
                      style={{ height: `${bar.heightPercent}%` }}
                      aria-hidden="true"
                    />
                    <div className="dashboardChartTooltip">
                      <span className="dashboardChartTooltipName" aria-hidden="true">
                        {bar.benefitName}
                      </span>
                      <span className="dashboardChartTooltipValue">
                        total : {formatWholeAmount(bar.amount)}
                      </span>
                    </div>
                  </div>
                  <span className="dashboardChartBarLabel">{bar.benefitName}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}
