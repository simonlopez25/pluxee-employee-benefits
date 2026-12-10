import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { Button } from '../../atoms/Button/Button'
import { MonthSelector } from '../../molecules/MonthSelector/MonthSelector'
import './DashboardHeader.css'

export function DashboardHeader({
  selectedPeriod,
  onPeriodChange,
  pendingTotalCount = 0,
  onExport,
  isExporting = false,
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const firstName = user?.full_name?.split(' ')[0] || 'administrador'

  return (
    <header className="dashboardHeader">
      <div className="dashboardHeaderText">
        <h1 className="dashboardHeaderTitle">Hola, {firstName}</h1>
        <p className="dashboardHeaderSubtitle">Así van los beneficios de la empresa este mes.</p>
      </div>
      <div className="dashboardHeaderActions">
        <MonthSelector selectedPeriod={selectedPeriod} onPeriodChange={onPeriodChange} />
        <Button variant="secondary" onClick={onExport} disabled={isExporting}>
          {isExporting ? 'Exportando...' : 'Exportar CSV'}
        </Button>
        <Button variant="primary" onClick={() => navigate('/expenses')}>
          Revisar gastos ({pendingTotalCount})
        </Button>
      </div>
    </header>
  )
}
