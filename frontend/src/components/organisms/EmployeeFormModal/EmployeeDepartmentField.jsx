import { CustomSelect } from '../../molecules/CustomSelect/CustomSelect'

export function EmployeeDepartmentField({
  departmentId,
  departmentRequired,
  groupOptions,
  onDepartmentChange,
  isSubmitting,
  errorField,
  validationError,
  onClearError,
}) {
  return (
    <div className="employeeModalField">
      <label htmlFor="employeeDepartment" className="employeeModalLabel">
        Departamento {departmentRequired && <span className="employeeModalRequiredMark">*</span>}
      </label>
      <CustomSelect
        id="employeeDepartment"
        value={departmentId ?? ''}
        onChange={(nextValue) => {
          onDepartmentChange(nextValue || null)
          onClearError()
        }}
        options={[
          { value: '', label: 'Seleccionar departamento' },
          ...groupOptions.map((department) => ({
            value: department.id,
            label: department.name,
          })),
        ]}
        placeholder="Seleccionar departamento"
        disabled={isSubmitting || !departmentRequired}
        hasError={errorField === 'department'}
      />
      {!departmentRequired && (
        <p className="employeeModalFieldNote">
          Los administradores no tienen departamento asignado.
        </p>
      )}
      {errorField === 'department' && (
        <span className="employeeModalErrorMessage">{validationError}</span>
      )}
    </div>
  )
}
