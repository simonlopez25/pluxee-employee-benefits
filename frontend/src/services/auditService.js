import { request } from './http'

export const getAuditLogs = async (filters = {}) => {
  const params = new URLSearchParams()

  if (filters.entity_type) params.append('entity_type', filters.entity_type)
  if (filters.action) params.append('action', filters.action)
  if (filters.actor_id) params.append('actor_id', String(filters.actor_id))
  if (filters.date_from) params.append('date_from', filters.date_from)
  if (filters.date_to) params.append('date_to', filters.date_to)
  if (filters.page) params.append('page', String(filters.page))
  if (filters.size) params.append('size', String(filters.size))

  const query = params.toString()
  const path = `/audit-logs${query ? `?${query}` : ''}`

  const data = await request(path)
  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    size: data.size || 20,
  }
}

export const getAuditLog = async (auditLogId) => {
  const data = await request(`/audit-logs/${auditLogId}`)
  return data
}

export const getExpenseHistory = async (expenseId) => {
  const data = await request(`/expenses/${expenseId}/history`)
  return data || []
}
