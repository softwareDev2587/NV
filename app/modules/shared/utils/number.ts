export const formatNumber = (value: number, locale: string = 'es-ES'): string => {
  if (!Number.isFinite(value)) return '-'

  return new Intl.NumberFormat(locale, { maximumFractionDigits: 10 }).format(value)
}
