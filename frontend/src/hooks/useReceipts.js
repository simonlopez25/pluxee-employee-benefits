import { useEffect, useState } from 'react'
import { getExpense, getReceipt } from '../services/expenseService'

export function useReceipts(expenseId) {
  const [receipts, setReceipts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState(null)

  useEffect(() => {
    let isCancelled = false
    let urls = []
    const loadReceipts = async () => {
      try {
        const expense = await getExpense(expenseId)
        const files = await Promise.all(
          expense.attachments.map((attachment) => getReceipt(expenseId, attachment.id))
        )
        if (!isCancelled) {
          urls = files.map((file) => URL.createObjectURL(file))
          setReceipts(
            expense.attachments.map((attachment, index) => ({
              id: attachment.id,
              name: attachment.original_name,
              mimeType: attachment.mime_type,
              url: urls[index],
            }))
          )
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(error.message || 'Error al cargar el justificante')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadReceipts()

    return () => {
      isCancelled = true
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [expenseId])

  return { receipts, isLoading, errorMessage }
}
