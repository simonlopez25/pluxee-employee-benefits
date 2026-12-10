import { request, requestBlob } from './http'

const mapEmployeesFromApi = (data) => ({
  withPackage: Number(data?.with_package || 0),
  total: Number(data?.total || 0),
})

const mapBudgetFromApi = (data) => ({
  globalAmount: Number(data?.global_amount || 0),
  groupsCount: Number(data?.groups_count || 0),
})

const mapAssignedFromApi = (data) => ({
  amount: Number(data?.amount || 0),
  percentOfBudget: Number(data?.percent_of_budget || 0),
})

const mapConsumedFromApi = (data) => ({
  amount: Number(data?.amount || 0),
  approvedAmount: Number(data?.approved_amount || 0),
  pendingAmount: Number(data?.pending_amount || 0),
  pendingCount: Number(data?.pending_count || 0),
})

const mapDepartmentFromApi = (item) => ({
  departmentId: item.department_id,
  departmentName: item.department_name,
  currency: item.currency,
  allocatedAmount: Number(item.allocated_amount || 0),
  consumedAmount: Number(item.consumed_amount || 0),
})

const mapBenefitConsumptionFromApi = (item) => ({
  benefitId: item.benefit_id,
  benefitName: item.benefit_name,
  amount: Number(item.amount || 0),
})

const mapPendingExpenseFromApi = (item) => ({
  expenseId: item.expense_id,
  description: item.description,
  employeeName: item.employee_name,
  benefitName: item.benefit_name,
  amount: Number(item.amount || 0),
  expenseDate: item.expense_date,
})

const mapList = (list, mapper) => (Array.isArray(list) ? list.map(mapper) : [])

const mapDashboardFromApi = (data) => ({
  period: data.period,
  hasBudget: Boolean(data.has_budget),
  employees: mapEmployeesFromApi(data.employees),
  budget: mapBudgetFromApi(data.budget),
  departments: mapList(data.departments, mapDepartmentFromApi),
  assigned: mapAssignedFromApi(data.assigned),
  consumed: mapConsumedFromApi(data.consumed),
  byBenefit: mapList(data.by_benefit, mapBenefitConsumptionFromApi),
  pending: mapList(data.pending, mapPendingExpenseFromApi),
  pendingTotalCount: Number(data.pending_total_count || 0),
})

const buildPeriodQuery = (period) => (period ? `?period=${encodeURIComponent(period)}` : '')

export const getDashboard = async (period) => {
  const data = await request(`/dashboard${buildPeriodQuery(period)}`)
  return mapDashboardFromApi(data)
}

export const downloadExpensesCsv = (period) =>
  requestBlob(`/dashboard/expenses/export${buildPeriodQuery(period)}`)
