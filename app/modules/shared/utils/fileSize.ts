const KB = 1024
const MB = KB * 1024
const GB = MB * 1024

type FileSizeUnit = 'B' | 'KB' | 'MB' | 'GB'

export const formatFileSize = (sizeBytes: number, locale: string = 'es-ES'): string => {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) return '-'

  let value = sizeBytes
  let unit: FileSizeUnit = 'B'

  if (sizeBytes >= GB) {
    value = sizeBytes / GB
    unit = 'GB'
  } else if (sizeBytes >= MB) {
    value = sizeBytes / MB
    unit = 'MB'
  } else if (sizeBytes >= KB) {
    value = sizeBytes / KB
    unit = 'KB'
  }

  return `${value.toLocaleString(locale, { maximumFractionDigits: 1 })} ${unit}`
}
