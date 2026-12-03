import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { EmployeeSidebar } from '../../organisms/EmployeeSidebar/EmployeeSidebar'
import { MobileTopbar } from '../../molecules/MobileTopbar/MobileTopbar'
import './EmployeeLayout.css'

export function EmployeeLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="employeeLayout">
      <MobileTopbar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((open) => !open)}
          controlsId="employee-sidebar"
      />
      <EmployeeSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          type="button"
          className="layoutBackdrop"
          aria-label="Cerrar menú"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <main className="employeeLayoutContent">
        <Outlet />
      </main>
    </div>
  )
}
