import { MONTH_NAMES } from '../../../utils/dates'

export const formatShortDate = (isoDate = '') => {
  const [year, month, day] = isoDate.split('-')
  const monthName = MONTH_NAMES[Number(month) - 1]
  if (!monthName) return ''
  return `${day} ${monthName.slice(0, 3)} ${year}`
}

export const formatPendingMeta = (item) =>
  [item.employeeName, item.benefitName, formatShortDate(item.expenseDate)].join(' · ')
