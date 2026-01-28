export const formatDate = (date: string | Date, locale: string = 'es-ES'): string => {
    if (!date) return '-'
    return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    }).format(new Date(date))
}
