import { Link } from 'react-router-dom'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { DashboardHeader } from '../../components/organisms/DashboardHeader/DashboardHeader'
import { DashboardKpis } from '../../components/organisms/DashboardKpis/DashboardKpis'
import { DashboardConsumptionChart } from '../../components/organisms/DashboardConsumptionChart/DashboardConsumptionChart'
import { DashboardPendingList } from '../../components/organisms/DashboardPendingList/DashboardPendingList'
import { DashboardDepartments } from '../../components/organisms/DashboardDepartments/DashboardDepartments'
import { Button } from '../../components/atoms/Button/Button'
import { Icon } from '../../components/atoms/Icon/Icon'
import { useDashboard } from '../../hooks/useDashboard'
import { useExpensesExport } from '../../hooks/useExpensesExport'
import './DashboardPage.css'

export function DashboardPage() {
  const { selectedPeriod, dashboard, isLoading, errorMessage, changePeriod, refetch } =
    useDashboard()
  const { isExporting, exportError, exportCsv } = useExpensesExport()

  const handleExport = () => {
    exportCsv(selectedPeriod)
  }

  const showNoBudgetNotice = !isLoading && dashboard && !dashboard.hasBudget

  return (
    <AdminLayout>
      <div className="dashboardPageContainer">
        <DashboardHeader
          selectedPeriod={selectedPeriod}
          onPeriodChange={changePeriod}
          pendingTotalCount={dashboard?.pendingTotalCount || 0}
          onExport={handleExport}
          isExporting={isExporting}
        />

        {errorMessage && (
          <div className="dashboardAlertError" role="alert">
            <Icon name="alert" size={16} className="dashboardAlertIcon" />
            <span className="dashboardAlertText">{errorMessage}</span>
            <Button variant="outline" size="sm" onClick={refetch}>
              Reintentar
            </Button>
          </div>
        )}

        {exportError && (
          <div className="dashboardAlertError" role="alert">
            <Icon name="alert" size={16} className="dashboardAlertIcon" />
            <span className="dashboardAlertText">{exportError}</span>
          </div>
        )}

        {showNoBudgetNotice && (
          <div className="dashboardAlertInfo" role="status">
            <Icon name="info" size={16} className="dashboardAlertIcon" />
            <span className="dashboardAlertText">
              Este mes no tiene presupuesto global definido.
            </span>
            <Link to="/budgets" className="dashboardAlertLink">
              Ir a presupuestos
            </Link>
          </div>
        )}

        {isLoading ? (
          <div className="dashboardSkeleton">
            <div className="dashboardSkeletonCards">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="dashboardSkeletonCard" />
              ))}
            </div>
            <div className="dashboardSkeletonChart" />
          </div>
        ) : (
          dashboard && (
            <>
              <DashboardKpis
                hasBudget={dashboard.hasBudget}
                employees={dashboard.employees}
                budget={dashboard.budget}
                assigned={dashboard.assigned}
                consumed={dashboard.consumed}
              />
              <div className="dashboardPageGrid">
                <DashboardConsumptionChart items={dashboard.byBenefit} />
                <DashboardPendingList items={dashboard.pending} />
              </div>
              <DashboardDepartments items={dashboard.departments} />
            </>
          )
        )}
      </div>
    </AdminLayout>
  )
}
