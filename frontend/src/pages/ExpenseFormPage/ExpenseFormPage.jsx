import { useState } from 'react'
import { Button } from '../../components/atoms/Button/Button'
import { Icon } from '../../components/atoms/Icon/Icon'
import { CustomSelect } from '../../components/molecules/CustomSelect/CustomSelect'
import { useMyBalance } from '../../hooks/useMyBalance'
import { createExpense } from '../../services/expenseService'
import { ApiError } from '../../services/http'
import './ExpenseFormPage.css'

const MAX_FILES = 3
const MAX_BYTES = 1.5 * 1024 * 1024
const MAX_MB = MAX_BYTES / 1048576
const TOTAL_BYTES = 4 * 1024 * 1024
const TOTAL_MB = TOTAL_BYTES / 1048576
const DESCRIPTION_MAX = 200
const ACCEPTED_TYPES = ['application/pdf', 'image/png', 'image/jpeg']
const ACCEPT = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg'

const formatEuros = (value) =>
  `${Number(value).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`

const toIsoDate = (date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function ExpenseFormPage() {
  const { balance, error, loading } = useMyBalance('No se pudo cargar tu saldo.')

  const today = toIsoDate(new Date())
  const [benefitId, setBenefitId] = useState('')
  const [amount, setAmount] = useState('')
  const [expenseDate, setExpenseDate] = useState(today)
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <p className="expense-form__state">Cargando tu saldo…</p>
  if (error) return <p className="expense-form__state expense-form__state--error">{error}</p>
  if (!balance) return null

  const options = balance.by_benefit.map((item) => ({
    value: String(item.benefit_id),
    label: item.benefit_name,
  }))
  const minDate = balance.period ? `${balance.period.slice(0, 7)}-01` : today

  function clearMessages() {
    setFormError('')
    setSuccess('')
  }

  function validate() {
    const errors = {}
    const amountValue = Number(amount)

    if (!benefitId) errors.benefitId = 'Selecciona un beneficio'
    if (!amount || Number.isNaN(amountValue) || amountValue <= 0) {
      errors.amount = 'El importe debe ser mayor que 0'
    }
    if (!expenseDate) {
      errors.expenseDate = 'Indica la fecha del gasto'
    } else if (expenseDate < minDate || expenseDate > today) {
      errors.expenseDate = 'La fecha del gasto debe estar dentro del mes en curso'
    }
    if (!description.trim()) {
      errors.description = 'Indica el comercio donde realizaste el gasto'
    } else if (description.trim().length > DESCRIPTION_MAX) {
      errors.description = `Máximo ${DESCRIPTION_MAX} caracteres`
    }
    if (files.length === 0) errors.files = 'Adjunta al menos un justificante'
    else if (files.length > MAX_FILES) errors.files = `Máximo ${MAX_FILES} justificantes`
    else if (files.reduce((sum, file) => sum + file.size, 0) > TOTAL_BYTES) {
      errors.files = `Los justificantes suman más de ${TOTAL_MB} MB en total`
    }

    return errors
  }

  function handleFilesChange(event) {
    const selected = Array.from(event.target.files || [])
    const next = [...files]
    let message = ''

    for (const file of selected) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        message = `«${file.name}» no es un PDF, PNG ni JPEG`
        continue
      }
      if (file.size > MAX_BYTES) {
        message = `«${file.name}» supera los ${MAX_MB} MB`
        continue
      }
      if (next.some((item) => item.name === file.name && item.size === file.size)) continue
      if (next.length >= MAX_FILES) {
        message = `Máximo ${MAX_FILES} justificantes`
        continue
      }
      next.push(file)
    }

    setFiles(next)
    setFieldErrors((prev) => ({ ...prev, files: message }))
    event.target.value = ''
  }

  function removeFile(index) {
    setFiles((prev) => prev.filter((_, position) => position !== index))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    clearMessages()

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await createExpense({ benefitId, amount, expenseDate, description, files })
      setSuccess('Gasto registrado. Pendiente de revisión por RR.HH.')
      setBenefitId('')
      setAmount('')
      setExpenseDate(today)
      setDescription('')
      setFiles([])
    } catch (requestError) {
      setFormError(
        requestError instanceof ApiError
          ? requestError.message
          : 'No se pudo registrar el gasto. Inténtalo de nuevo.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="expense-form">
      <div className="expense-form__inner">
        <header className="expense-form__header">
          <h1>Registrar gasto</h1>
          <p className="expense-form__subtitle">
            Saldo disponible: {formatEuros(balance.available_total)}
          </p>
        </header>

        <form className="expense-form__card" onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="expense-form__alert expense-form__alert--error" role="alert">
              {formError}
            </p>
          )}
          {success && (
            <p className="expense-form__alert expense-form__alert--success" role="status">
              {success}
            </p>
          )}

          <div className="expense-form__field">
            <label className="expense-form__label" htmlFor="expenseBenefit">
              Beneficio
            </label>
            <CustomSelect
              id="expenseBenefit"
              value={benefitId}
              onChange={(value) => {
                setBenefitId(value)
                setFieldErrors((prev) => ({ ...prev, benefitId: '' }))
              }}
              options={options}
              placeholder="Selecciona un beneficio"
              disabled={submitting}
              hasError={Boolean(fieldErrors.benefitId)}
            />
            {fieldErrors.benefitId && (
              <span className="expense-form__error" role="alert">
                {fieldErrors.benefitId}
              </span>
            )}
          </div>

          <div className="expense-form__row">
            <div className="expense-form__field">
              <label className="expense-form__label" htmlFor="expenseAmount">
                Importe (€)
              </label>
              <input
                id="expenseAmount"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                placeholder="0,00"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setFieldErrors((prev) => ({ ...prev, amount: '' }))
                }}
                className={`expense-form__input ${
                  fieldErrors.amount ? 'expense-form__input--invalid' : ''
                }`}
                aria-invalid={Boolean(fieldErrors.amount)}
                aria-describedby={fieldErrors.amount ? 'expenseAmountError' : undefined}
                disabled={submitting}
              />
              {fieldErrors.amount && (
                <span id="expenseAmountError" className="expense-form__error" role="alert">
                  {fieldErrors.amount}
                </span>
              )}
            </div>

            <div className="expense-form__field">
              <label className="expense-form__label" htmlFor="expenseDate">
                Fecha
              </label>
              <input
                id="expenseDate"
                type="date"
                min={minDate}
                max={today}
                value={expenseDate}
                onChange={(event) => {
                  setExpenseDate(event.target.value)
                  setFieldErrors((prev) => ({ ...prev, expenseDate: '' }))
                }}
                className={`expense-form__input ${
                  fieldErrors.expenseDate ? 'expense-form__input--invalid' : ''
                }`}
                aria-invalid={Boolean(fieldErrors.expenseDate)}
                aria-describedby={fieldErrors.expenseDate ? 'expenseDateError' : undefined}
                disabled={submitting}
              />
              {fieldErrors.expenseDate && (
                <span id="expenseDateError" className="expense-form__error" role="alert">
                  {fieldErrors.expenseDate}
                </span>
              )}
            </div>
          </div>

          <div className="expense-form__field">
            <label className="expense-form__label" htmlFor="expenseDescription">
              Comercio
            </label>
            <input
              id="expenseDescription"
              type="text"
              maxLength={DESCRIPTION_MAX}
              placeholder="p. ej. Honest Greens"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
                setFieldErrors((prev) => ({ ...prev, description: '' }))
              }}
              className={`expense-form__input ${
                fieldErrors.description ? 'expense-form__input--invalid' : ''
              }`}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={fieldErrors.description ? 'expenseDescriptionError' : undefined}
              disabled={submitting}
            />
            {fieldErrors.description && (
              <span id="expenseDescriptionError" className="expense-form__error" role="alert">
                {fieldErrors.description}
              </span>
            )}
          </div>

          <div className="expense-form__field">
            <span className="expense-form__label" id="expenseFilesLabel">
              Justificantes
            </span>
            <div className="expense-form__dropzone">
              <input
                id="expenseFiles"
                type="file"
                multiple
                accept={ACCEPT}
                className="expense-form__fileInput"
                aria-labelledby="expenseFilesLabel"
                aria-describedby="expenseFilesHint expenseFilesError"
                onChange={handleFilesChange}
                disabled={submitting}
              />
              <label className="expense-form__dropzoneLabel" htmlFor="expenseFiles">
                <Icon name="upload" size={20} />
                <span>Adjuntar ticket o factura</span>
              </label>
            </div>
            <p id="expenseFilesHint" className="expense-form__hint">
              PDF, PNG o JPEG. Máximo {MAX_FILES} ficheros de {MAX_MB} MB y {TOTAL_MB} MB en total.
            </p>
            {fieldErrors.files && (
              <span id="expenseFilesError" className="expense-form__error" role="alert">
                {fieldErrors.files}
              </span>
            )}

            {files.length > 0 && (
              <ul className="expense-form__fileList" aria-live="polite">
                {files.map((file, index) => (
                  <li key={`${file.name}-${file.size}`} className="expense-form__fileItem">
                    <span className="expense-form__fileName">{file.name}</span>
                    <span className="expense-form__fileSize">
                      {(file.size / 1048576).toFixed(1)} MB
                    </span>
                    <button
                      type="button"
                      className="expense-form__fileRemove"
                      onClick={() => removeFile(index)}
                      aria-label={`Quitar ${file.name}`}
                      disabled={submitting}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="expense-form__submit"
          >
            {submitting ? 'Enviando…' : 'Enviar gasto'}
          </Button>
        </form>
      </div>
    </div>
  )
}
