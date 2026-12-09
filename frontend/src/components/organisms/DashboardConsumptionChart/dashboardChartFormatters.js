const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]

const niceNumber = (value) => {
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  const normalized = value / magnitude
  const step = NICE_STEPS.find((nice) => nice >= normalized) ?? 10
  return step * magnitude
}

const computeScale = (items = []) => {
  const maxAmount = items.reduce((max, item) => Math.max(max, item.amount), 0)
  if (maxAmount <= 0) return null

  const step = niceNumber(maxAmount / 4)
  const max = step * 4
  return { max, step }
}

export const buildChartBars = (items = []) => {
  const scale = computeScale(items)
  if (!scale) return []

  return items.map((item) => ({
    ...item,
    heightPercent: Math.round((item.amount / scale.max) * 100),
  }))
}

export const buildAxisTicks = (items = []) => {
  const scale = computeScale(items)
  if (!scale) return []

  return [4, 3, 2, 1, 0].map((index) => scale.step * index)
}
