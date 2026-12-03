import { CustomSelect } from '../../molecules/CustomSelect/CustomSelect'
import { ROLE_OPTIONS } from './EmployeeFormValidation'

export function EmployeeEditFields({ role, onRoleChange, isSubmitting }) {
  return (
    <div className="employeeModalField">
      <label htmlFor="employeeRole" className="employeeModalLabel">
        Rol <span className="employeeModalRequiredMark">*</span>
      </label>
      <CustomSelect
        id="employeeRole"
        value={role}
        onChange={onRoleChange}
        options={ROLE_OPTIONS}
        disabled={isSubmitting}
      />
    </div>
  )
}
