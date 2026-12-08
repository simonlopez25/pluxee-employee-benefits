import { Link } from 'react-router-dom'
import { ProgressBar } from '../../molecules/ProgressBar/ProgressBar'
import { calculatePercent, formatAmountsLabel } from './dashboardDepartmentsFormatters'
import './DashboardDepartments.css'

export function DashboardDepartments({ items = [] }) {
  return (
    <section className="dashboardDepartments" aria-label="Presupuesto por grupo">
      <div className="dashboardDepartmentsHeader">
        <h2 className="dashboardDepartmentsTitle">Presupuesto por grupo</h2>
        <Link to="/budgets" className="dashboardDepartmentsLink">
          Ver presupuestos
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="dashboardDepartmentsEmpty">Ningún grupo tiene presupuesto este mes.</p>
      ) : (
        <ul className="dashboardDepartmentsList">
          {items.map((item) => (
            <li key={item.departmentId} className="dashboardDepartmentsItem">
              <div className="dashboardDepartmentsInfo">
                <p className="dashboardDepartmentsName">{item.departmentName}</p>
                <p className="dashboardDepartmentsAmounts">
                  {formatAmountsLabel(item.consumedAmount, item.allocatedAmount, item.currency)}
                </p>
              </div>
              <div className="dashboardDepartmentsProgress">
                <ProgressBar value={calculatePercent(item.consumedAmount, item.allocatedAmount)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
