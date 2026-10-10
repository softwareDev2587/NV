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
