import { postForm, request } from './http'

export function createExpense({ benefitId, amount, expenseDate, description, files }) {
  const formData = new FormData()
  formData.append('benefit_id', benefitId)
  formData.append('amount', amount)
  formData.append('expense_date', expenseDate)
  formData.append('description', description)
  files.forEach((file) => formData.append('files', file))
  return postForm('/expenses', formData)
}

export function getMyExpenses({ status, dateFrom, dateTo } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (dateFrom) params.set('date_from', dateFrom)
  if (dateTo) params.set('date_to', dateTo)
  const query = params.toString()
  return request(`/expenses/my-history${query ? `?${query}` : ''}`)
}

