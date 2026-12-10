import { Icon } from '../../atoms/Icon/Icon'
import { formatCurrency } from '../../../utils/format'
import { formatCountLabel, formatPercent } from './dashboardKpisFormatters'
import './DashboardKpis.css'

export function DashboardKpis({ hasBudget, employees, budget, assigned, consumed }) {
  const budgetValue = hasBudget ? formatCurrency(budget.globalAmount) : '—'
  const budgetHint = hasBudget
    ? formatCountLabel(budget.groupsCount, 'grupo', 'grupos')
    : 'Sin presupuesto definido'
  const assignedHint = hasBudget
    ? `${formatPercent(assigned.percentOfBudget)} del presupuesto · asignación actual`
    : 'Asignación actual'
  const pendingHint = formatCountLabel(
    consumed.pendingCount,
    'gasto pendiente este mes',
    'gastos pendientes este mes'
  )

  return (
    <section className="dashboardKpis" aria-label="Métricas clave">
      <article className="dashboardKpiCard">
        <div className="dashboardKpiHeader">
          <p className="dashboardKpiLabel">Empleados con paquete</p>
          <span className="dashboardKpiIcon dashboardKpiIconSoft">
            <Icon name="groups" size={18} />
          </span>
        </div>
        <p className="dashboardKpiValue">
          {employees.withPackage} / {employees.total}
        </p>
      </article>

      <article className="dashboardKpiCard">
        <div className="dashboardKpiHeader">
          <p className="dashboardKpiLabel">Presupuesto global</p>
          <span className="dashboardKpiIcon dashboardKpiIconPrimary">
            <Icon name="wallet" size={18} />
          </span>
        </div>
        <p className="dashboardKpiValue">{budgetValue}</p>
        <p className="dashboardKpiHint">{budgetHint}</p>
      </article>

      <article className="dashboardKpiCard">
        <div className="dashboardKpiHeader">
          <p className="dashboardKpiLabel">Saldo asignado</p>
          <span className="dashboardKpiIcon dashboardKpiIconSoft">
            <Icon name="assignments" size={18} />
          </span>
        </div>
        <p className="dashboardKpiValue">{formatCurrency(assigned.amount)}</p>
        <p className="dashboardKpiHint">{assignedHint}</p>
      </article>

      <article className="dashboardKpiCard">
        <div className="dashboardKpiHeader">
          <p className="dashboardKpiLabel">Consumido</p>
          <span className="dashboardKpiIcon dashboardKpiIconSuccess">
            <Icon name="expenses" size={18} />
          </span>
        </div>
        <p className="dashboardKpiValue">{formatCurrency(consumed.amount)}</p>
        <p className="dashboardKpiHint">{pendingHint}</p>
      </article>
    </section>
  )
}
