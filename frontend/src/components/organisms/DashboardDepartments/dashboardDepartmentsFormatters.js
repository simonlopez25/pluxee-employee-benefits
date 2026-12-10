import { formatCurrency } from '../../../utils/format'

export const calculatePercent = (consumed, allocated) => {
  if (!allocated || allocated <= 0) return 0
  return (consumed / allocated) * 100
}

export const formatAmountsLabel = (consumed, allocated, currency) =>
  `${formatCurrency(consumed, { currency })} de ${formatCurrency(allocated, { currency })}`
