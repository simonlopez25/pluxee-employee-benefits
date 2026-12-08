export const buildChartBars = (items = []) => {
  const maxAmount = items.reduce((max, item) => Math.max(max, item.amount), 0)
  if (maxAmount <= 0) return []

  return [...items]
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({ ...item, heightPercent: Math.round((item.amount / maxAmount) * 100) }))
}
