import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import PasswordChangeGuard from './components/PasswordChangeGuard'
import ChangePasswordForm from './components/ChangePasswordForm/ChangePasswordForm'
import Login from './pages/Login/Login'
import Profile from './pages/Profile/Profile'
import { BenefitsCatalogPage } from './pages/BenefitsCatalogPage/BenefitsCatalogPage'
import { BudgetsPage } from './pages/BudgetsPage/BudgetsPage'
import { GroupsPage } from './pages/GroupsPage/GroupsPage'
import { EmployeesPage } from './pages/EmployeesPage/EmployeesPage'
import { PlaceholderPage } from './pages/PlaceholderPage/PlaceholderPage'
import { EmployeeHomePage } from './pages/EmployeeHomePage/EmployeeHomePage'
import { EmployeePackagesPage } from './pages/EmployeePackagesPage/EmployeePackagesPage'
import { EmployeeLayout } from './components/templates/EmployeeLayout/EmployeeLayout'
import './styles/App.css'

function ChangePasswordRoute() {
  const { user } = useAuth()
  return (
    <ChangePasswordForm
      isForced={true}
      onSuccess={() =>
        window.location.assign(
          user?.role === 'ADMIN' ? '/dashboard' : '/empleado'
        )
      }
    />
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="appWrapper">
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/change-password" element={<ChangePasswordRoute />} />
            </Route>

            <Route element={<ProtectedRoute role="ADMIN" />}>
              <Route element={<PasswordChangeGuard />}>
                <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
                <Route path="/employees" element={<EmployeesPage />} />
                <Route path="/admin/employees" element={<Navigate to="/employees" replace />} />
                <Route
                  path="/dashboard"
                  element={
                    <PlaceholderPage
                      title="Dashboard"
                      description="Resumen general de beneficios y métricas clave."
                    />
                  }
                />
                <Route path="/groups" element={<GroupsPage />} />
                <Route path="/budgets" element={<BudgetsPage />} />
                <Route path="/catalog" element={<BenefitsCatalogPage />} />
                <Route
                  path="/assignments"
                  element={
                    <PlaceholderPage
                      title="Asignaciones"
                      description="Asignaciones de paquetes a empleados y equipos."
                    />
                  }
                />
                <Route
                  path="/expenses"
                  element={
                    <PlaceholderPage
                      title="Gestión de gastos"
                      description="Aprobación y seguimiento de solicitudes de gastos."
                    />
                  }
                />
              </Route>
            </Route>

            <Route element={<ProtectedRoute role="EMPLOYEE" />}>
              <Route element={<PasswordChangeGuard />}>
                <Route element={<EmployeeLayout />}>
                  <Route path="/empleado" element={<EmployeeHomePage />} />
                  <Route path="/empleado/beneficios" element={<EmployeePackagesPage />} />
                </Route>
              </Route>
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<PasswordChangeGuard />}>
                <Route path="/profile" element={<Profile />} />
                <Route path="/perfil" element={<Navigate to="/profile" replace />} />
              </Route>
            </Route>

            <Route path="/" element={<Navigate to="/catalog" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App