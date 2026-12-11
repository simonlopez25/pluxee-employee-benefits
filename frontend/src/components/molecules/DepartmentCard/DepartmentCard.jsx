import { Badge } from '../../atoms/Badge/Badge'
import { Button } from '../../atoms/Button/Button'
import { Icon } from '../../atoms/Icon/Icon'
import {
  formatBudgetLabel,
  formatEmployeeLabel,
  formatPackagesSummary,
} from './departmentCardFormatters'
import './DepartmentCard.css'

export function DepartmentCard({ department, onEdit, onToggleStatus }) {
  const {
    name,
    currency,
    isActive,
    employeeCount = 0,
    packages = [],
    monthlyBudget = null,
  } = department

  const cardStatusClass = isActive ? 'departmentCardActive' : 'departmentCardInactive'
  const { visibleNames, extraCount, isEmpty: noPackages } = formatPackagesSummary(packages)
  const packagesLabel = noPackages
    ? 'Sin paquetes'
    : `${visibleNames.join(', ')}${extraCount > 0 ? ` +${extraCount}` : ''}`

  return (
    <article className={`departmentCard ${cardStatusClass}`}>
      <header className="departmentCardHeader">
        <div className="departmentCardIdentity">
          <span className="departmentCardIconWrapper">
            <Icon name="groups" size={20} />
          </span>
          <div className="departmentCardHeading">
            <h3 className="departmentCardTitle">{name}</h3>
            <Badge variant={isActive ? 'active' : 'inactive'}>
              {isActive ? 'Activo' : 'Inactivo'}
            </Badge>
          </div>
        </div>
        <span className="departmentCardPill">{formatEmployeeLabel(employeeCount)}</span>
      </header>

      <dl className="departmentCardStats">
        <div className="departmentCardStat">
          <dt className="departmentCardStatLabel">Paquetes</dt>
          <dd className="departmentCardStatValue">{packagesLabel}</dd>
        </div>
        <div className="departmentCardStat">
          <dt className="departmentCardStatLabel">Presupuesto del mes</dt>
          <dd className="departmentCardStatValue">{formatBudgetLabel(monthlyBudget, currency)}</dd>
        </div>
      </dl>

      <footer className="departmentCardFooter">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(department)}
          icon={<Icon name="edit" size={14} />}
        >
          Editar
        </Button>
        <Button
          variant={isActive ? 'ghost' : 'secondary'}
          size="sm"
          onClick={() => onToggleStatus(department)}
        >
          {isActive ? 'Desactivar' : 'Reactivar'}
        </Button>
      </footer>
    </article>
  )
}
