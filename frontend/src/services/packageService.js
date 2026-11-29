import { getJson, postJson } from './http'

export function getPackages() {
  return getJson('/packages')
}

export function createPackage(packageData) {
  return postJson('/packages', packageData)
}

export function getActiveDepartments() {
  return getJson('/departments?is_active=true')
}