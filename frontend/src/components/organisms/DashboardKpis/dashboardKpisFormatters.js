export const formatPercent = (value = 0) =>
  `${Number(value || 0).toLocaleString('es-ES', { maximumFractionDigits: 1 })}%`

export const formatCountLabel = (count, singular, plural) =>
  `${count} ${count === 1 ? singular : plural}`
