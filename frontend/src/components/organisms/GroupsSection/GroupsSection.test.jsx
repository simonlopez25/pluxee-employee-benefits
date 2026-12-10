import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GroupsSection } from './GroupsSection'
import { createDepartment, getDepartments } from '../../../services/departmentService'
import { getMonthlyBudgets } from '../../../services/budgetService'
import { ApiError } from '../../../services/http'

vi.mock('../../../services/departmentService', () => ({
  getDepartments: vi.fn(),
  createDepartment: vi.fn(),
  updateDepartment: vi.fn(),
}))
vi.mock('../../../services/budgetService', () => ({ getMonthlyBudgets: vi.fn() }))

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
})
