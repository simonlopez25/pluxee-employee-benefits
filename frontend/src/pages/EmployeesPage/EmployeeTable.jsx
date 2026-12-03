import { formatDate, STATUS_LABELS } from './EmployeesPage.utils'
import { Badge } from '../../components/atoms/Badge/Badge'
import { Button } from '../../components/atoms/Button/Button'
import { Icon } from '../../components/atoms/Icon/Icon'
import './EmployeeTable.css'

export function EmployeeTable({
  employees,
  departments,
  currentUserId,
  isSubmitting,
  isDeactivating,
  isReactivating,
  onEdit,
  onDeactivate,
  onReactivate,
}) {
  const isCurrentAdmin = (employeeId) => currentUserId === employeeId

  const getDepartmentName = (departmentId) => {
    if (!departmentId) return '—'
    const dept = departments.find((d) => d.id === departmentId)
    return dept ? dept.name : '-'
  }

  if (!employees.length) return null

  return (
    <div className="employeesTableWrapper">
      <table className="employeesTable">
        <thead>
          <tr>
            <th className="employeesTableCell">Empleado</th>
            <th className="employeesTableCell">Correo</th>
            <th className="employeesTableCell">Rol</th>
            <th className="employeesTableCell">Departamento</th>
            <th className="employeesTableCell">Estado</th>
            <th className="employeesTableCell">Fecha de baja</th>
            <th className="employeesTableCell employeesTableActions">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id} className="employeesTableRow">
              <td className="employeesTableCell">
                <span className="employeesTableName">{employee.fullName}</span>
              </td>
              <td className="employeesTableCell">{employee.email}</td>
              <td className="employeesTableCell">
                <Badge variant={employee.role === 'ADMIN' ? 'basic' : 'default'}>
                  {employee.role === 'ADMIN' ? 'Administrador' : 'Empleado'}
                </Badge>
              </td>
              <td className="employeesTableCell">{getDepartmentName(employee.departmentId)}</td>
              <td className="employeesTableCell">
                <Badge variant={employee.isActive ? 'active' : 'inactive'}>
                  {STATUS_LABELS[employee.isActive]}
                </Badge>
              </td>
              <td className="employeesTableCell">
                {employee.isActive ? (
                  <span className="employeesTableNone">—</span>
                ) : (
                  <span>{formatDate(employee.deactivatedAt)}</span>
                )}
              </td>
              <td className="employeesTableCell employeesTableActions">
                <EmployeeActions
                  employee={employee}
                  isCurrentAdmin={isCurrentAdmin(employee.id)}
                  isSubmitting={isSubmitting}
                  isDeactivating={isDeactivating}
                  isReactivating={isReactivating}
                  onEdit={onEdit}
                  onDeactivate={onDeactivate}
                  onReactivate={onReactivate}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EmployeeActions({
  employee,
  isCurrentAdmin,
  isSubmitting,
  isDeactivating,
  isReactivating,
  onEdit,
  onDeactivate,
  onReactivate,
}) {
  if (!employee.isActive) {
    if (isCurrentAdmin) {
      return <span className="employeesActionsNone">Tú (administrador)</span>
    }
    return (
      <div className="employeesActionsGroup">
        <Button
          variant="primary"
          size="sm"
          onClick={() => onReactivate(employee)}
          disabled={isSubmitting || isReactivating}
          icon={<Icon name="check" size={14} />}
        >
          Reactivar
        </Button>
      </div>
    )
  }

  if (isCurrentAdmin) {
    return (
      <div className="employeesActionsGroup">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(employee)}
          disabled={isSubmitting || isDeactivating || isReactivating}
          icon={<Icon name="edit" size={14} />}
        >
          Editar
        </Button>
        <span className="employeesActionsNote">Tú (administrador)</span>
      </div>
    )
  }

  return (
    <div className="employeesActionsGroup">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onEdit(employee)}
        disabled={isSubmitting || isDeactivating || isReactivating}
        icon={<Icon name="edit" size={14} />}
      >
        Editar
      </Button>
      <Button
        variant="danger"
        size="sm"
        onClick={() => onDeactivate(employee)}
        disabled={isSubmitting || isDeactivating || isReactivating}
        icon={<Icon name="close" size={14} />}
      >
        Dar de baja
      </Button>
    </div>
  )
}
