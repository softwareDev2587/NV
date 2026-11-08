// Un filtro está aplicado si tiene valor y no es el comodín «todos» de los selects
export const countActiveFilters = (values: unknown[]): number =>
  values.filter((value) => {
    if (typeof value === 'string') return value.trim() !== '' && value !== 'all'
    return Boolean(value)
  }).length
