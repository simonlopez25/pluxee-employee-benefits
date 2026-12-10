import { useEffect, useRef, useState } from 'react'
import { Button } from '../../atoms/Button/Button'
import './RejectExpenseModal.css'

export function RejectExpenseModal({ expense, isSaving, errorMessage, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const trimmedReason = reason.trim()
  const reasonRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    previousFocusRef.current = document.activeElement
    reasonRef.current?.focus()
    return () => {
      previousFocusRef.current?.focus?.()
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = (event) => {
    event.preventDefault()
    onConfirm(expense, trimmedReason)
  }

  return (
    <div
      className="rejectModalBackdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <form
        className="rejectModalContainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rejectModalTitle"
        onSubmit={handleSubmit}
      >
        <h2 id="rejectModalTitle" className="rejectModalTitle">
          Rechazar gasto de {expense.user_full_name}
        </h2>

        <label htmlFor="rejectReason" className="rejectModalLabel">
          Motivo del rechazo
        </label>
        <textarea
          id="rejectReason"
          ref={reasonRef}
          className="rejectModalTextarea"
          rows={4}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />

        {errorMessage && (
          <p className="rejectModalError" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="rejectModalFooter">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="danger" disabled={isSaving || trimmedReason === ''}>
            Rechazar
          </Button>
        </div>
      </form>
    </div>
  )
}
