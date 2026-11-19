// Números sin símbolo de moneda: cantidades, cajas, unidades, kilos y porcentajes.
export const formatNumber = (value: number, digits = 2, locale: string = 'es-ES'): string => {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value)
}

// Hasta `digits` decimales, sin ceros de cola: 1 → «1», 0,125 → «0,125».
export const formatNumberUpTo = (value: number, digits = 3, locale: string = 'es-ES'): string => {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits
  }).format(value)
}
