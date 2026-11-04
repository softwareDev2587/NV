export const formatCurrency = (value: number, locale: string = 'es-ES'): string => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

// Convierte un importe en euros a céntimos enteros para comparar sin errores de coma flotante.
export const toCents = (value: number): number => Math.round(value * 100)
