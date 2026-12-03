import { request, postJson } from './http'

export function getPackages() {
  return request('/packages')
}

export function createPackage(packageData) {
  return postJson('/packages', packageData)
}

export function getActiveDepartments() {
  return request('/departments?is_active=true')
}
