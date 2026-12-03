import { useState } from 'react'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { AssignmentsPanel } from '../../components/organisms/AssignmentsPanel/AssignmentsPanel'
import { usePackages } from '../../hooks/usePackages'
import './AssignmentsPage.css'

export function AssignmentsPage() {
  const { packages, departments, isLoading, errorMessage } = usePackages()
  const [selectedId, setSelectedId] = useState('')

  const selectedPackage = packages.find((item) => item.id === Number(selectedId))

  const getDepartmentName = (departmentId) =>
    departments.find((item) => item.id === departmentId)?.name ?? ''

  return (
    <AdminLayout>
      <div className="assignmentsPage">
        <header>
          <h1 className="assignmentsPageTitle">Asignaciones</h1>
          <p className="assignmentsPageSubtitle">
            Asigna un paquete a los empleados de su departamento y ajusta importes concretos.
          </p>
        </header>

        {isLoading && <p>Cargando paquetes...</p>}
        {errorMessage && <p role="alert">{errorMessage}</p>}

        {!isLoading && !errorMessage && (
          <label className="assignmentsPageField">
            Paquete
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              <option value="">Elige un paquete</option>
              {packages.map((item) => (
                <option key={item.id} value={item.id}>
                  {`${item.name} · ${getDepartmentName(item.department_id)}`}
                </option>
              ))}
            </select>
          </label>
        )}

        {selectedPackage && (
          <AssignmentsPanel key={selectedPackage.id} packageItem={selectedPackage} />
        )}
      </div>
    </AdminLayout>
  )
}
