import { useEffect } from 'react'
import { Button } from '../../atoms/Button/Button'
import { useReceipts } from '../../../hooks/useReceipts'
import './ReceiptViewerModal.css'

export function ReceiptViewerModal({ expense, onClose }) {
  const { receipts, isLoading, errorMessage } = useReceipts(expense.id)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className="receiptModalBackdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="receiptModalContainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receiptModalTitle"
      >
        <h2 id="receiptModalTitle" className="receiptModalTitle">
          Justificante de {expense.user_full_name}
        </h2>

        {isLoading && <p>Cargando justificante...</p>}
        {errorMessage && <p role="alert">{errorMessage}</p>}
        {!isLoading && !errorMessage && receipts.length === 0 && (
          <p>Este gasto no tiene justificante.</p>
        )}

        {receipts.map((receipt) =>
          receipt.mimeType === 'application/pdf' ? (
            <iframe
              key={receipt.id}
              className="receiptModalFile"
              src={receipt.url}
              title={receipt.name}
            />
          ) : (
            <img
              key={receipt.id}
              className="receiptModalFile"
              src={receipt.url}
              alt={receipt.name}
            />
          )
        )}

        <div className="receiptModalFooter">
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  )
}
