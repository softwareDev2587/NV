const MAX_SIDE = 1600
const FALLBACK_SIDE = 1280
const MAX_BYTES = 500 * 1024
const QUALITY = 0.8
const FALLBACK_QUALITY = 0.6

export type EncodedImage = { blob: Blob; data: string }

type CanvasSource = ImageBitmap | HTMLCanvasElement

const encode = async (source: CanvasSource, maxSide: number, quality: number): Promise<Blob> => {
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(source.width * scale)
  canvas.height = Math.round(source.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas no disponible')
  // Fondo blanco: el JPEG no tiene transparencia
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(source, 0, 0, canvas.width, canvas.height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo codificar la imagen'))),
      'image/jpeg',
      quality
    )
  })
}

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

/**
 * Redimensiona a 1600 px en el lado mayor y pasa a JPEG (calidad 0,8).
 * Si pesa más de 500 KB repite con calidad 0,6 y, si aún pesa más, a 1280 px.
 * Lo comparten las fotos y las páginas de PDF.
 */
export const encodeCanvasSource = async (source: CanvasSource): Promise<EncodedImage> => {
  let blob = await encode(source, MAX_SIDE, QUALITY)
  if (blob.size > MAX_BYTES) blob = await encode(source, MAX_SIDE, FALLBACK_QUALITY)
  if (blob.size > MAX_BYTES) blob = await encode(source, FALLBACK_SIDE, FALLBACK_QUALITY)
  return { blob, data: await toBase64(blob) }
}

export const compressImage = async (file: File): Promise<EncodedImage> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    return await encodeCanvasSource(bitmap)
  } finally {
    bitmap.close()
  }
}

export const PAGE_RENDER_SIDE = MAX_SIDE
