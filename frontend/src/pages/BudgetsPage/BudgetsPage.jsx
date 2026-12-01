import { useMemo, useState } from 'react'
import { AdminLayout } from '../../components/templates/AdminLayout/AdminLayout'
import { GlobalBudgetSummary } from '../../components/organisms/GlobalBudgetSummary/GlobalBudgetSummary'
import { GlobalBudgetModal } from '../../components/organisms/GlobalBudgetModal/GlobalBudgetModal'
import { DepartmentBudgetsTable } from '../../components/organisms/DepartmentBudgetsTable/DepartmentBudgetsTable'
import { DepartmentBudgetModal } from '../../components/organisms/DepartmentBudgetModal/DepartmentBudgetModal'
import { Icon } from '../../components/atoms/Icon/Icon'
import { Button } from '../../components/atoms/Button/Button'
import {
  saveBenefitReferences,
  saveDepartmentBudget,
  saveGlobalBudget,
} from '../../services/budgetService'
import { useAutoDismiss } from '../../hooks/useAutoDismiss'
import { useBudgets } from '../../hooks/useBudgets'
import './BudgetsPage.css'

export function BudgetsPage() {
  const {
    selectedPeriod,
    overview,
    activeBenefits,
    mergedDepartments,
    isLoading,
    errorMessage,
    changePeriod,
    refetch,
  } = useBudgets()
  const [successMessage, setSuccessMessage] = useState(null)

  const [isGlobalModalOpen, setIsGlobalModalOpen] = useState(false)
  const [isSubmittingGlobal, setIsSubmittingGlobal] = useState(false)
  const [globalApiError, setGlobalApiError] = useState(null)

  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false)
  const [selectedDeptForModal, setSelectedDeptForModal] = useState(null)
  const [isSubmittingDept, setIsSubmittingDept] = useState(false)
  const [deptApiError, setDeptApiError] = useState(null)

  useAutoDismiss(successMessage, setSuccessMessage)

  const handlePeriodChange = (newPeriod) => {
    changePeriod(newPeriod)
  }

  const handleOpenGlobalModal = () => {
    setGlobalApiError(null)
    setIsGlobalModalOpen(true)
  }

  const handleCloseGlobalModal = () => {
    if (!isSubmittingGlobal) {
      setIsGlobalModalOpen(false)
      setGlobalApiError(null)
    }
  }

  const handleSaveGlobal = async (totalAmount) => {
    setIsSubmittingGlobal(true)
    setGlobalApiError(null)
    try {
      await saveGlobalBudget(selectedPeriod, totalAmount)
      setSuccessMessage('Presupuesto global actualizado correctamente')
      setIsGlobalModalOpen(false)
      refetch()
    } catch (error) {
      setGlobalApiError(
        error.message || 'Error al guardar el presupuesto global'
      )
    } finally {
      setIsSubmittingGlobal(false)
    }
  }

  const handleOpenDeptModal = (dept) => {
    setSelectedDeptForModal(dept)
    setDeptApiError(null)
    setIsDeptModalOpen(true)
  }

  const handleCloseDeptModal = () => {
    if (!isSubmittingDept) {
      setIsDeptModalOpen(false)
      setSelectedDeptForModal(null)
      setDeptApiError(null)
    }
  }

  const handleSaveDepartment = async ({ allocatedAmount, references }) => {
    if (!selectedDeptForModal) return

    setIsSubmittingDept(true)
    setDeptApiError(null)
    try {
      await saveDepartmentBudget(
        selectedDeptForModal.departmentId,
        selectedPeriod,
        allocatedAmount
      )

      if (Array.isArray(references) && references.length > 0) {
        await saveBenefitReferences(
          selectedDeptForModal.departmentId,
          selectedPeriod,
          references
        )
      }

      setSuccessMessage(
        `Presupuesto de ${selectedDeptForModal.departmentName} actualizado correctamente`
      )
      setIsDeptModalOpen(false)
      setSelectedDeptForModal(null)
      refetch()
    } catch (error) {
      setDeptApiError(
        error.message || 'Error al guardar el presupuesto del departamento'
      )
    } finally {
      setIsSubmittingDept(false)
    }
  }

  const availableCeilingForSelectedDept = useMemo(() => {
    if (!overview || !selectedDeptForModal) return 0
    const currentAllocated = selectedDeptForModal.allocatedAmount || 0
    return Number(overview.unallocatedAmount || 0) + Number(currentAllocated)
  }, [overview, selectedDeptForModal])

  const handleRetry = () => {
    refetch()
  }

  return (
    <AdminLayout>
      <div className="budgetsPageContainer">
        <GlobalBudgetSummary
          overview={overview}
          selectedPeriod={selectedPeriod}
          onPeriodChange={handlePeriodChange}
          onOpenConfigureGlobal={handleOpenGlobalModal}
        />

        {successMessage && (
          <div className="budgetsAlertSuccess" role="status">
            <Icon name="check" size={16} className="budgetsAlertIcon" />
            <span className="budgetsAlertText">{successMessage}</span>
            <button
              type="button"
              className="budgetsAlertDismiss"
              onClick={() => setSuccessMessage(null)}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="budgetsAlertError" role="alert">
            <Icon name="close" size={16} className="budgetsAlertIcon" />
            <span className="budgetsAlertText">{errorMessage}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="budgetsRetryButton"
            >
              Reintentar
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="budgetsTableSkeleton">
            <div className="skeletonTableHeader" />
            {[1, 2, 3].map((item) => (
              <div key={item} className="skeletonTableRow" />
            ))}
          </div>
        ) : (
          <DepartmentBudgetsTable
            departments={mergedDepartments}
            onEditDepartment={handleOpenDeptModal}
          />
        )}

        <GlobalBudgetModal
          isOpen={isGlobalModalOpen}
          period={selectedPeriod}
          currentTotal={overview?.totalAmount || 0}
          allocatedFloor={overview?.allocatedToDepartments || 0}
          onClose={handleCloseGlobalModal}
          onSubmit={handleSaveGlobal}
          isSubmitting={isSubmittingGlobal}
          apiError={globalApiError}
        />

        <DepartmentBudgetModal
          isOpen={isDeptModalOpen}
          department={selectedDeptForModal}
          availableCeiling={availableCeilingForSelectedDept}
          activeBenefits={activeBenefits}
          onClose={handleCloseDeptModal}
          onSubmit={handleSaveDepartment}
          isSubmitting={isSubmittingDept}
          apiError={deptApiError}
        />
      </div>
    </AdminLayout>
  )
}
