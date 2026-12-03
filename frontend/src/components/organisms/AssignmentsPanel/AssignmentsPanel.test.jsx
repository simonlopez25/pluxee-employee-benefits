import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignmentsPanel } from './AssignmentsPanel'
import {
  assignPackage,
  getPackageAssignments,
  updateAssignedAmount,
} from '../../../services/assignmentService'
import { ApiError } from '../../../services/http'

vi.mock('../../../services/assignmentService', () => ({
  getPackageAssignments: vi.fn(),
  assignPackage: vi.fn(),
  updateAssignedAmount: vi.fn(),
}))

const PACKAGE = { id: 5, name: 'Comida', default_amount: '100.00', department_id: 1 }
const ANA_ASSIGNED = {
  user_id: 1,
  full_name: 'Ana',
  assignment_id: 10,
  assigned_amount: '100.00',
  status: 'ASSIGNED',
}
const LUIS_UNASSIGNED = {
  user_id: 2,
  full_name: 'Luis',
  assignment_id: null,
  assigned_amount: null,
  status: 'UNASSIGNED',
}

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  cleanup()
})

describe('AssignmentsPanel', () => {
  it('muestra los empleados con su estado', async () => {
    getPackageAssignments.mockResolvedValue([ANA_ASSIGNED, LUIS_UNASSIGNED])
    render(<AssignmentsPanel packageItem={PACKAGE} />)

    expect(await screen.findByText('Ana')).toBeInTheDocument()
    expect(screen.getByText('Asignado')).toBeInTheDocument()
    expect(screen.getByText('Sin asignar')).toBeInTheDocument()
    expect(screen.queryByText('Ajustado')).not.toBeInTheDocument()
  })

  it('asigna el paquete a todos y recarga la lista', async () => {
    const user = userEvent.setup()
    getPackageAssignments.mockResolvedValue([LUIS_UNASSIGNED])
    assignPackage.mockResolvedValue({ package_id: 5, assigned_count: 1, already_assigned_count: 0 })
    render(<AssignmentsPanel packageItem={PACKAGE} />)

    await user.click(await screen.findByRole('button', { name: 'Asignar a todos' }))

    expect(assignPackage).toHaveBeenCalledWith(5)
    expect(await screen.findByText('Paquete asignado a 1 empleado(s)')).toBeInTheDocument()
    expect(getPackageAssignments).toHaveBeenCalledTimes(2)
  })

  it('muestra "Ajustado" y restablece el importe del paquete', async () => {
    const user = userEvent.setup()
    getPackageAssignments.mockResolvedValue([{ ...ANA_ASSIGNED, assigned_amount: '60.00' }])
    updateAssignedAmount.mockResolvedValue({})
    render(<AssignmentsPanel packageItem={PACKAGE} />)

    expect(await screen.findByText('Ajustado')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Restablecer' }))

    expect(updateAssignedAmount).toHaveBeenCalledWith(10, '100.00')
  })

  it('muestra el error de la API si no hay presupuesto', async () => {
    const user = userEvent.setup()
    getPackageAssignments.mockResolvedValue([LUIS_UNASSIGNED])
    assignPackage.mockRejectedValue(
      new ApiError('conflict', 'No hay presupuesto suficiente en el departamento', 409)
    )
    render(<AssignmentsPanel packageItem={PACKAGE} />)

    await user.click(await screen.findByRole('button', { name: 'Asignar a todos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No hay presupuesto suficiente')
  })
})
