import { formatCurrency } from '../../../utils/format'

export const formatEmployeeLabel = (count = 0) => {
  const safeCount = Number(count) || 0
  return `${safeCount} ${safeCount === 1 ? 'empleado' : 'empleados'}`
}

export const formatPackagesSummary = (packages = []) => {
  if (!Array.isArray(packages) || packages.length === 0) {
    return { visibleNames: [], extraCount: 0, isEmpty: true }
  }

  return {
    visibleNames: packages.slice(0, 2).map((pkg) => pkg.name),
    extraCount: Math.max(0, packages.length - 2),
    isEmpty: false,
  }
}

export const formatBudgetLabel = (monthlyBudget, currency = 'EUR') => {
  const amount = monthlyBudget?.allocatedAmount ?? monthlyBudget?.amount
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    return 'Sin presupuesto'
  }

  return formatCurrency(Number(amount), { currency })
}
