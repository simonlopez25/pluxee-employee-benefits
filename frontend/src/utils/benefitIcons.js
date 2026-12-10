export const getIconNameByBenefitName = (name = '') => {
  const normalized = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  if (normalized.includes('comida') || normalized.includes('restaurante')) return 'restaurant'
  if (normalized.includes('transporte') || normalized.includes('viaje')) return 'transport'
  if (
    normalized.includes('formacion') ||
    normalized.includes('educacion') ||
    normalized.includes('curso')
  )
    return 'training'
  if (
    normalized.includes('salud') ||
    normalized.includes('medico') ||
    normalized.includes('seguro')
  )
    return 'health'
  if (
    normalized.includes('guarderia') ||
    normalized.includes('hijo') ||
    normalized.includes('infantil')
  )
    return 'daycare'
  return 'catalog'
}
