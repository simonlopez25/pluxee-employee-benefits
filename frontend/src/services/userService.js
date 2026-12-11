import { patchJson, postJson, request } from './http'

const mapUserFromApi = (item) => ({
  id: item.id,
  fullName: item.full_name,
  email: item.email,
  role: item.role,
  departmentId: item.department_id,
  mustChangePassword: Boolean(item.must_change_password),
  isActive: Boolean(item.is_active),
  deactivatedAt: item.deactivated_at || null,
})

const mapUserToApi = (userData) => {
  const payload = {}
  if (userData.fullName !== undefined) {
    payload.full_name = userData.fullName.trim()
  }
  if (userData.email !== undefined) {
    payload.email = userData.email.trim().toLowerCase()
  }
  if (userData.departmentId !== undefined) {
    payload.department_id = userData.departmentId
  }
  if (userData.role !== undefined) {
    payload.role = userData.role
  }
  return payload
}

export const getUsers = async (page = 1, size = 20) => {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  const data = await request(`/users?${params}`)
  if (data.items) {
    return {
      items: Array.isArray(data.items) ? data.items.map(mapUserFromApi) : [],
      total: data.total,
      page: data.page,
      size: data.size,
    }
  }
  return { items: Array.isArray(data) ? data.map(mapUserFromApi) : [], total: 0, page: 1, size: 20 }
}

export const createUser = async (userData) => {
  const data = await postJson('/users', {
    full_name: userData.fullName.trim(),
    email: userData.email.trim().toLowerCase(),
    temporary_password: userData.temporaryPassword,
    department_id: Number(userData.departmentId),
  })
  return mapUserFromApi(data)
}

export const updateUser = async (userId, userData) => {
  const payload = mapUserToApi(userData)
  const data = await patchJson(`/users/${userId}`, payload)
  return mapUserFromApi(data)
}

export const deactivateUser = async (userId) => {
  const data = await patchJson(`/users/${userId}/deactivate`, {})
  return mapUserFromApi(data)
}

export const reactivateUser = async (userId) => {
  const data = await patchJson(`/users/${userId}/reactivate`, {})
  return mapUserFromApi(data)
}
