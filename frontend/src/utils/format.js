export const formatCurrency = (amount, options = {}) => {
  const num = typeof amount === 'string' ? Number(amount) : amount
  const {
    currency = 'EUR',
    style = 'currency',
    minimumFractionDigits,
    maximumFractionDigits,
  } = options

  if (style === 'decimal') {
    return num.toLocaleString('es-ES', {
      minimumFractionDigits: minimumFractionDigits ?? 2,
      maximumFractionDigits: maximumFractionDigits ?? 2,
    })
  }

  return num.toLocaleString('es-ES', {
    style,
    currency,
    minimumFractionDigits: minimumFractionDigits ?? 2,
    maximumFractionDigits: maximumFractionDigits ?? 2,
  })
}
