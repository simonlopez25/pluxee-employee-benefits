import { postForm } from './http'

export function createExpense({ benefitId, amount, expenseDate, description, files }) {
  const formData = new FormData()
  formData.append('benefit_id', benefitId)
  formData.append('amount', amount)
  formData.append('expense_date', expenseDate)
  formData.append('description', description)
  files.forEach((file) => formData.append('files', file))
  return postForm('/expenses', formData)
}
