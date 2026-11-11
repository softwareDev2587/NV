import { RECOMMENDER_MAX_PDF_BYTES } from '../../domain'
import { encodeCanvasSource, PAGE_RENDER_SIDE, type EncodedImage } from './compressImage'

export type PdfPageImage = EncodedImage & { page: number }

export type PdfImages = {
  pages: PdfPageImage[]
  // Páginas del documento, para avisar de las que no caben
  totalPages: number
}

export class PdfTooLargeError extends Error {}

// pdfjs-dist se carga solo al elegir un PDF: no entra en el bundle inicial.
// El worker se sirve desde el propio origen (?url de Vite), sin CDN.
const loadPdfjs = async () => {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs
}

/**
 * Pinta las primeras `maxPages` páginas del PDF en un canvas (lado mayor a 1600 px) y las pasa
 * por la misma compresión que las fotos. Solo se pinta la página: sin capa de texto,
 * anotaciones ni formularios. Falla si el PDF pesa demasiado, está protegido o dañado.
 */
export const renderPdfPages = async (file: File, maxPages: number): Promise<PdfImages> => {
  if (file.size > RECOMMENDER_MAX_PDF_BYTES) throw new PdfTooLargeError()

  const pdfjs = await loadPdfjs()
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    // pdf.js ya no usa eval desde la v5; se deja explícito para no necesitar 'unsafe-eval'
    isEvalSupported: false,
    // Sin WebAssembly (pediría 'wasm-unsafe-eval' en la CSP) ni recursos remotos:
    // sin cMaps ni fuentes estándar, se usan las del sistema
    useWasm: false,
    useWorkerFetch: false,
    enableXfa: false,
    stopAtErrors: true
  } as Parameters<typeof pdfjs.getDocument>[0])

  try {
    const document = await loadingTask.promise
    const pageCount = Math.min(document.numPages, maxPages)
    const pages: PdfPageImage[] = []

    // Una a una, para no bloquear el móvil con varias páginas a la vez
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
      const page = await document.getPage(pageNumber)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({
        scale: PAGE_RENDER_SIDE / Math.max(base.width, base.height)
      })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      await page.render({
        canvas,
        viewport,
        annotationMode: pdfjs.AnnotationMode.DISABLE,
        background: '#ffffff'
      }).promise
      page.cleanup()

      pages.push({ ...(await encodeCanvasSource(canvas)), page: pageNumber })
      canvas.width = 0
      canvas.height = 0
    }

    return { pages, totalPages: document.numPages }
  } finally {
    await loadingTask.destroy()
  }
}
