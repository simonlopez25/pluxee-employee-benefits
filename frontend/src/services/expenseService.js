import { patchJson, postForm, request, requestBlob } from './http'

export function createExpense({ benefitId, amount, expenseDate, description, files }) {
  const formData = new FormData()
  formData.append('benefit_id', benefitId)
  formData.append('amount', amount)
  formData.append('expense_date', expenseDate)
  formData.append('description', description)
  files.forEach((file) => formData.append('files', file))
  return postForm('/expenses', formData)
}

export async function getMyExpenses({ status, dateFrom, dateTo, page, size } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (dateFrom) params.set('date_from', dateFrom)
  if (dateTo) params.set('date_to', dateTo)
  if (page) params.set('page', String(page))
  if (size) params.set('size', String(size))
  const query = params.toString()
  const data = await request(`/expenses/my-history${query ? `?${query}` : ''}`)
  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    size: data.size || 20,
  }
}

export async function getExpenses({ status, page, size } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status_filter', status)
  if (page) params.set('page', String(page))
  if (size) params.set('size', String(size))
  const query = params.toString()
  const data = await request(`/expenses${query ? `?${query}` : ''}`)
  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    size: data.size || 10,
    counts: data.counts || {},
  }
}

export function getExpense(expenseId) {
  return request(`/expenses/${expenseId}`)
}

export function approveExpense(expenseId) {
  return patchJson(`/expenses/${expenseId}/approve`, {})
}

export function rejectExpense(expenseId, reason) {
  return patchJson(`/expenses/${expenseId}/reject`, { reason })
}

export function getReceipt(expenseId, attachmentId) {
  return requestBlob(`/expenses/${expenseId}/attachments/${attachmentId}`)
}
