import { useState } from 'react'
import { CustomSelect } from '../../components/molecules/CustomSelect/CustomSelect'
import { AssignmentsPanel } from '../../components/organisms/AssignmentsPanel/AssignmentsPanel'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { usePackages } from '../../hooks/usePackages'
import './AssignmentsPage.css'

export function AssignmentsPage() {
  const { packages, departments, isLoading, errorMessage } = usePackages()
  const [selectedId, setSelectedId] = useState('')

  const selectedPackage = packages.find((item) => item.id === Number(selectedId))

  const getDepartmentName = (departmentId) =>
    departments.find((item) => item.id === departmentId)?.name ?? ''

  const packageOptions = packages.map((item) => ({
    value: item.id,
    label: `${item.name} · ${getDepartmentName(item.department_id)}`,
  }))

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
          <div className="assignmentsPageField">
            <label htmlFor="assignmentsPackage" className="assignmentsPageLabel">
              Paquete
            </label>
            <CustomSelect
              id="assignmentsPackage"
              value={selectedId}
              onChange={setSelectedId}
              options={packageOptions}
              placeholder="Elige un paquete"
            />
          </div>
        )}

        {selectedPackage && (
          <AssignmentsPanel key={selectedPackage.id} packageItem={selectedPackage} />
        )}
      </div>
    </AdminLayout>
  )
}
