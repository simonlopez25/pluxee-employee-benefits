export function EmployeeCreateFields({
  temporaryPassword,
  onTemporaryPasswordChange,
  isSubmitting,
  errorField,
  validationError,
  onClearError,
}) {
  const hasError = errorField === 'temporaryPassword'

  return (
    <div className="employeeModalField employeeCreateField">
      <label htmlFor="employeeTemporaryPassword" className="employeeModalLabel">
        Contraseña temporal <span className="employeeModalRequiredMark">*</span>
      </label>
      <input
        id="employeeTemporaryPassword"
        type="password"
        maxLength={128}
        placeholder="Mínimo 10 caracteres"
        autoComplete="new-password"
        value={temporaryPassword}
        onChange={(event) => {
          onTemporaryPasswordChange(event.target.value)
          onClearError()
        }}
        className={`employeeModalInput ${hasError ? 'employeeModalInputError' : ''}`}
        disabled={isSubmitting}
      />
      <p className="employeeModalFieldNote employeeCreateFieldNote">
        El empleado deberá cambiarla al iniciar sesión.
      </p>
      {hasError && (
        <span className="employeeModalErrorMessage employeeCreateErrorMessage">
          {validationError}
        </span>
      )}
    </div>
  )
}
