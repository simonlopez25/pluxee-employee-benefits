import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ProtectedRoute from '../components/ProtectedRoute'
import PasswordChangeGuard from '../components/PasswordChangeGuard'
import ChangePasswordForm from '../components/ChangePasswordForm/ChangePasswordForm'
import Login from '../pages/Login/Login'
import Profile from '../pages/Profile/Profile'
import { BenefitsCatalogPage } from '../pages/BenefitsCatalogPage/BenefitsCatalogPage'
import { BudgetsPage } from '../pages/BudgetsPage/BudgetsPage'
import { GroupsPage } from '../pages/GroupsPage/GroupsPage'
import { EmployeesPage } from '../pages/EmployeesPage/EmployeesPage'
import { PlaceholderPage } from '../pages/PlaceholderPage/PlaceholderPage'
import { AssignmentsPage } from '../pages/AssignmentsPage/AssignmentsPage'
import { EmployeeHomePage } from '../pages/EmployeeHomePage/EmployeeHomePage'
import { EmployeePackagesPage } from '../pages/EmployeePackagesPage/EmployeePackagesPage'
import { ExpenseFormPage } from '../pages/ExpenseFormPage/ExpenseFormPage'
import { EmployeeLayout } from '../components/templates/EmployeeLayout/EmployeeLayout'
import { AuditLogsPage } from '../pages/AuditLogsPage/AuditLogsPage'
import { ExpenseHistoryPage } from '../pages/ExpenseHistoryPage/ExpenseHistoryPage'

function ChangePasswordRoute() {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <ChangePasswordForm
      isForced={true}
      onSuccess={() =>
        navigate(user?.role === 'ADMIN' ? '/dashboard' : '/employee', { replace: true })
      }
    />
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/change-password" element={<ChangePasswordRoute />} />
      </Route>

      <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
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
          <Route path="/assignments" element={<AssignmentsPage />} />
          <Route
            path="/expenses"
            element={
              <PlaceholderPage
                title="Gestión de gastos"
                description="Aprobación y seguimiento de solicitudes de gastos."
              />
            }
          />
          <Route path="/expenses/history" element={<ExpenseHistoryPage />} />
          <Route path="/audit-logs" element={<AuditLogsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRole="EMPLOYEE" />}>
        <Route element={<PasswordChangeGuard />}>
          <Route element={<EmployeeLayout />}>
            <Route path="/employee" element={<EmployeeHomePage />} />
            <Route path="/employee/benefits" element={<EmployeePackagesPage />} />
            <Route
              path="/employee/expenses"
              element={
                <PlaceholderPage
                  layout={null}
                  title="Historial de gastos"
                  description="Consulta el estado de tus gastos registrados."
                />
              }
            />
            <Route path="/employee/expenses/new" element={<ExpenseFormPage />} />
          </Route>
        </Route>
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<PasswordChangeGuard />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/perfil" element={<Navigate to="/profile" replace />} />
        </Route>
      </Route>

      <Route path="/empleado" element={<Navigate to="/employee" replace />} />
      <Route path="/empleado/beneficios" element={<Navigate to="/employee/benefits" replace />} />

      <Route path="/" element={<Navigate to="/catalog" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
