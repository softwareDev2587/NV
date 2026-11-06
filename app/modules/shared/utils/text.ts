// «PALETA ii tarugo» → «Paleta Ii Tarugo». Normaliza textos del ERP que llegan con mayúsculas dispares.
export const capitalizeWords = (value: string, locale: string = 'es-ES'): string => {
  return value
    .trim()
    .toLocaleLowerCase(locale)
    .replace(/(^|[\s\-/(])(\p{L})/gu, (_, separator: string, letter: string) => {
      return separator + letter.toLocaleUpperCase(locale)
    })
}
