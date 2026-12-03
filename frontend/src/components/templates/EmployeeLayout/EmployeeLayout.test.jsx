import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EmployeeLayout } from './EmployeeLayout'
import { useAuth } from '../../../context/AuthContext'

vi.mock('../../../context/AuthContext', () => ({ useAuth: vi.fn() }))

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({
    user: { full_name: 'Ana López' },
    logout: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/employee']}>
      <Routes>
        <Route element={<EmployeeLayout />}>
          <Route path="/employee" element={<p>contenido-inicio</p>} />
          <Route path="/employee/benefits" element={<p>contenido-beneficios</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('EmployeeLayout — drawer móvil', () => {
  it('el botón hamburguesa apunta con aria-controls al id del sidebar', () => {
    renderLayout()

    const toggle = screen.getByRole('button', { name: 'Abrir menú' })
    expect(toggle).toHaveAttribute('aria-controls', 'employee-sidebar')
    expect(document.getElementById('employee-sidebar')).toBeInTheDocument()
  })

  it('al pulsar ☰ se abre el drawer y aparece el backdrop', async () => {
    const user = userEvent.setup()
    const { container } = renderLayout()

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    expect(document.getElementById('employee-sidebar')).toHaveClass('is-open')
    expect(container.querySelector('.mobileTopbarToggle')).toHaveAttribute('aria-expanded', 'true')
    expect(container.querySelector('.layoutBackdrop')).toBeInTheDocument()
  })

  it('al pulsar el backdrop se cierra el drawer', async () => {
    const user = userEvent.setup()
    const { container } = renderLayout()

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    await user.click(container.querySelector('.layoutBackdrop'))

    expect(document.getElementById('employee-sidebar')).not.toHaveClass('is-open')
    expect(container.querySelector('.layoutBackdrop')).not.toBeInTheDocument()
  })

  it('al navegar desde un enlace del drawer se cierra solo', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    await user.click(screen.getByRole('link', { name: 'Beneficios y paquetes' }))

    expect(document.getElementById('employee-sidebar')).not.toHaveClass('is-open')
    expect(screen.getByText('contenido-beneficios')).toBeInTheDocument()
  })
})
