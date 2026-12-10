import { Link } from 'react-router-dom'
import { Badge } from '../../atoms/Badge/Badge'
import { Icon } from '../../atoms/Icon/Icon'
import { formatCurrency } from '../../../utils/format'
import { getIconNameByBenefitName } from '../../../utils/benefitIcons'
import { formatPendingMeta } from './dashboardPendingFormatters'
import './DashboardPendingList.css'

export function DashboardPendingList({ items = [] }) {
  return (
    <section className="dashboardPending" aria-label="Pendientes de revisar">
      <div className="dashboardPendingHeader">
        <h2 className="dashboardPendingTitle">Pendientes de revisar</h2>
        <Link to="/expenses" className="dashboardPendingLink">
          Ver todos
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="dashboardPendingEmpty">No hay gastos pendientes de revisar.</p>
      ) : (
        <ul className="dashboardPendingList">
          {items.map((item) => (
            <li key={item.expenseId} className="dashboardPendingItem">
              <span className="dashboardPendingIcon">
                <Icon name={getIconNameByBenefitName(item.benefitName)} size={18} />
              </span>
              <div className="dashboardPendingInfo">
                <p className="dashboardPendingName">{item.description || item.benefitName}</p>
                <p className="dashboardPendingMeta">{formatPendingMeta(item)}</p>
              </div>
              <div className="dashboardPendingRight">
                <span className="dashboardPendingAmount">{formatCurrency(item.amount)}</span>
                <Badge variant="basic">pendiente</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
