import { patchJson, request } from './http'

export function getPackageAssignments(packageId) {
  return request(`/packages/${packageId}/assignments`)
}

export function assignPackage(packageId) {
  return request(`/packages/${packageId}/assignments`, { method: 'POST' })
}

export function updateAssignedAmount(assignmentId, amount) {
  return patchJson(`/employee-assignments/${assignmentId}`, {
    assigned_amount: Number(amount).toFixed(2),
  })
}
