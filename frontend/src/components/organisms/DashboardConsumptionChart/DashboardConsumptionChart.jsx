import { formatCurrency } from '../../../utils/format'
import { buildChartBars } from './dashboardChartFormatters'
import './DashboardConsumptionChart.css'

export function DashboardConsumptionChart({ items = [] }) {
  const bars = buildChartBars(items)

  return (
    <section className="dashboardChart" aria-label="Consumo por categoría">
      <div className="dashboardChartHeader">
        <h2 className="dashboardChartTitle">Consumo por categoría</h2>
      </div>

      {bars.length === 0 ? (
        <p className="dashboardChartEmpty">Sin consumo registrado este mes.</p>
      ) : (
        <ul className="dashboardChartBars">
          {bars.map((bar) => (
            <li key={bar.benefitId} className="dashboardChartBarItem">
              <span className="dashboardChartBarValue">
                {formatCurrency(bar.amount, { style: 'decimal' })}
              </span>
              <svg
                className="dashboardChartBarSvg"
                viewBox="0 0 10 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <rect
                  className="dashboardChartBarRect"
                  x="0"
                  y={100 - bar.heightPercent}
                  width="10"
                  height={bar.heightPercent}
                />
              </svg>
              <span className="dashboardChartBarLabel">{bar.benefitName}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
