import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GroupsSection } from './GroupsSection'
import {
  createDepartment,
  deactivateDepartment,
  getDepartments,
} from '../../../services/departmentService'
import { getMonthlyBudgets } from '../../../services/budgetService'
import { ApiError } from '../../../services/http'

vi.mock('../../../services/departmentService', () => ({
  getDepartments: vi.fn(),
  createDepartment: vi.fn(),
  updateDepartment: vi.fn(),
  deactivateDepartment: vi.fn(),
  reactivateDepartment: vi.fn(),
}))
vi.mock('../../../services/budgetService', () => ({ getMonthlyBudgets: vi.fn() }))

const ACTIVE_DEPARTMENT = {
  id: 7,
  name: 'Marketing',
  currency: 'EUR',
  isActive: true,
  employeeCount: 0,
  packages: [],
}

beforeEach(() => {
  vi.resetAllMocks()
  getDepartments.mockResolvedValue([])
  getMonthlyBudgets.mockResolvedValue({ departments: [] })
})

afterEach(() => {
  cleanup()
})

async function submitNewDepartment(user, name) {
  const buttons = await screen.findAllByRole('button', { name: /Nuevo departamento/ })
  await user.click(buttons[0])
  await user.type(screen.getByLabelText(/Nombre del departamento/), name)
  await user.click(screen.getByRole('button', { name: 'Crear departamento' }))
}

describe('GroupsSection', () => {
  it('muestra dentro del modal el mensaje del backend cuando el nombre ya existe', async () => {
    const user = userEvent.setup()
    createDepartment.mockRejectedValue(
      new ApiError('conflict', 'Ya existe un departamento con ese nombre.', 409)
    )
    render(<GroupsSection />)

    await submitNewDepartment(user, 'Ventas')

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ya existe un departamento con ese nombre.'
      )
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('muestra el mensaje que mande el backend aunque sea otro 409', async () => {
    const user = userEvent.setup()
    createDepartment.mockRejectedValue(new ApiError('conflict', 'Otro conflicto', 409))
    render(<GroupsSection />)

    await submitNewDepartment(user, 'Ventas')

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Otro conflicto'))
  })

  it('envía solo el nombre al crear un departamento (la divisa es siempre EUR)', async () => {
    const user = userEvent.setup()
    createDepartment.mockResolvedValue({ id: 1, name: 'Producto' })
    render(<GroupsSection />)

    await submitNewDepartment(user, 'Producto')

    await waitFor(() => expect(createDepartment).toHaveBeenCalledWith({ name: 'Producto' }))
  })

  it('desactiva un departamento tras confirmar en el modal', async () => {
    const user = userEvent.setup()
    getDepartments.mockResolvedValue([ACTIVE_DEPARTMENT])
    deactivateDepartment.mockResolvedValue({ ...ACTIVE_DEPARTMENT, isActive: false })
    render(<GroupsSection />)

    await user.click(await screen.findByRole('button', { name: 'Desactivar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(deactivateDepartment).toHaveBeenCalledWith(7))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Departamento "Marketing" desactivado'
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('muestra en el modal el error del backend si tiene empleados activos', async () => {
    const user = userEvent.setup()
    getDepartments.mockResolvedValue([ACTIVE_DEPARTMENT])
    deactivateDepartment.mockRejectedValue(
      new ApiError('conflict', 'No se puede desactivar un departamento con empleados activos.', 409)
    )
    render(<GroupsSection />)

    await user.click(await screen.findByRole('button', { name: 'Desactivar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('empleados activos')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('devuelve el foco al botón de la tarjeta al cerrar el modal', async () => {
    const user = userEvent.setup()
    getDepartments.mockResolvedValue([ACTIVE_DEPARTMENT])
    render(<GroupsSection />)

    const cardButton = await screen.findByRole('button', { name: 'Desactivar' })
    await user.click(cardButton)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(cardButton).toHaveFocus()
  })
})
