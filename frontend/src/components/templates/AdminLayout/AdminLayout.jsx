import { useState } from 'react'
import { AdminSidebar } from '../../organisms/AdminSidebar/AdminSidebar'
import { MobileTopbar } from '../../molecules/MobileTopbar/MobileTopbar'
import './AdminLayout.css'

export function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="adminLayoutContainer">
      <MobileTopbar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((open) => !open)}
          controlsId="admin-sidebar"
      />
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          type="button"
          className="layoutBackdrop"
          aria-label="Cerrar menú"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <main className="adminLayoutMain">
        <div className="adminLayoutContentWrapper">{children}</div>
      </main>
    </div>
  )
}
