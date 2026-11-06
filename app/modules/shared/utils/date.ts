export const formatDate = (date: string | Date, locale: string = 'es-ES'): string => {
  if (!date) return '-'
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(date))
}

export const formatDateLong = (date: string | Date, locale: string = 'es-ES'): string => {
  if (!date) return '-'
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(date))
}

export const formatTime = (date: string | Date, locale: string = 'es-ES'): string => {
  if (!date) return '-'
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date))
  return `${time} h`
}

// Fechas de <input type="date"> ('YYYY-MM-DD') en hora local, sin desfases por zona horaria.
export const toInputDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const parseInputDate = (value: string): Date | null => {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

export const addDaysToInputDate = (value: string, days: number): string => {
  const date = parseInputDate(value)
  if (!date) return ''
  date.setDate(date.getDate() + days)
  return toInputDate(date)
}

export const formatInputDate = (value: string, locale: string = 'es-ES'): string => {
  const date = parseInputDate(value)
  if (!date) return ''
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date)
}

// Antigüedad en lenguaje natural: «hoy», «hace 3 días», «hace 2 meses»
export const formatTimeAgo = (date: string | Date, locale: string = 'es-ES'): string => {
  if (!date) return '-'
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (days < 1) return rtf.format(0, 'day')
  if (days < 30) return rtf.format(-days, 'day')
  if (days < 365) return rtf.format(-Math.floor(days / 30), 'month')
  return rtf.format(-Math.floor(days / 365), 'year')
}
