import type { TCreatedPdf, TDocumentDefinitions } from 'pdfmake/interfaces'
import { buildBudgetFileName, type BudgetDocument } from '../../domain'
import {
  buildBudgetPdfDefinition,
  type BudgetPdfImages,
  type BudgetPdfTexts
} from '../pdf/buildBudgetPdfDefinition'
import { blobToDataUrl } from '~/modules/shared/utils/blob'
import { formatCurrency } from '~/modules/shared/utils/currency'
import { formatInputDate } from '~/modules/shared/utils/date'

export type BudgetPdfAction = 'view' | 'email' | 'download'

type PdfMake = { createPdf: (definition: TDocumentDefinitions) => TCreatedPdf }

const IMAGE_URLS = {
  logo: '/company-logo.png',
  aenor14001: '/aenor-iso-14001.png',
  aenor9001: '/aenor-iso-9001.png'
} as const

// Cachés a nivel de módulo: pdfmake (~1 MB con fuentes) y las imágenes se cargan una vez por sesión.
let pdfMakePromise: Promise<PdfMake> | null = null
const imagePromises = new Map<string, Promise<string>>()

// Si la carga falla se olvida la promesa, para reintentar en el siguiente clic.
const loadPdfMake = (): Promise<PdfMake> => {
  if (!pdfMakePromise) {
    pdfMakePromise = Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/vfs_fonts')
    ]).then(([{ default: pdfMake }, { default: vfs }]) => {
      pdfMake.addVirtualFileSystem(vfs)
      return pdfMake
    })
    pdfMakePromise.catch(() => (pdfMakePromise = null))
  }
  return pdfMakePromise
}

const loadImage = (url: string): Promise<string> => {
  const cached = imagePromises.get(url)
  if (cached) return cached

  const promise = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(`No se ha podido cargar ${url}`)
      return response.blob()
    })
    .then(blobToDataUrl)
  imagePromises.set(url, promise)
  promise.catch(() => imagePromises.delete(url))
  return promise
}

const loadImages = async (): Promise<BudgetPdfImages> => {
  const [logo, aenor14001, aenor9001] = await Promise.all([
    loadImage(IMAGE_URLS.logo),
    loadImage(IMAGE_URLS.aenor14001),
    loadImage(IMAGE_URLS.aenor9001)
  ])
  return { logo, aenor14001, aenor9001 }
}

const openMailto = (subject: string, body: string) => {
  const anchor = document.createElement('a')
  anchor.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  anchor.click()
}

export const useBudgetPdf = () => {
  const { t } = useI18n()
  const toast = useToast()
  const { showError } = useErrorToast()

  const loadingAction = ref<BudgetPdfAction | null>(null)
  const loading = computed(() => loadingAction.value !== null)

  const buildTexts = (): BudgetPdfTexts => ({
    title: t('budgets.export.pdfTexts.title'),
    number: t('budgets.export.pdfTexts.number'),
    client: t('budgets.export.pdfTexts.client'),
    clientCode: t('budgets.export.pdfTexts.clientCode'),
    clientNif: t('budgets.export.pdfTexts.clientNif'),
    clientBusinessName: t('budgets.export.pdfTexts.clientBusinessName'),
    commercial: t('budgets.export.pdfTexts.commercial'),
    date: t('budgets.export.pdfTexts.date'),
    validUntil: t('budgets.export.pdfTexts.validUntil'),
    attention: t('budgets.export.pdfTexts.attention'),
    page: (current, total) => t('budgets.export.pdfTexts.page', { current, total }),
    promotion: (code) => t('budgets.export.pdfTexts.promotion', { code }),
    currency: t('budgets.export.pdfTexts.currency'),
    validityNote: t('budgets.export.pdfTexts.validityNote'),
    priceUnits: {
      kg: t('budgets.lines.priceUnits.kg'),
      unit: t('budgets.lines.priceUnits.unit')
    },
    columns: {
      reference: t('budgets.lines.columns.reference'),
      product: t('budgets.lines.columns.product'),
      saleMode: t('budgets.lines.columns.saleMode'),
      boxes: t('budgets.lines.columns.boxes'),
      units: t('budgets.lines.columns.units'),
      kilos: t('budgets.export.pdfTexts.columns.kilos'),
      price: t('budgets.lines.columns.price'),
      vat: t('budgets.export.pdfTexts.columns.vat'),
      discountPercent: t('budgets.export.pdfTexts.columns.discountPercent'),
      discountAmount: t('budgets.export.pdfTexts.columns.discountAmount'),
      amount: t('budgets.lines.columns.amount')
    },
    summary: {
      linesSubtotal: t('budgets.summary.linesSubtotal'),
      generalDiscount: t('budgets.summary.generalDiscount'),
      taxableBase: t('budgets.summary.taxableBase'),
      vat: (rate, base) =>
        `${t('budgets.summary.vatRate', { rate })} (${t('budgets.summary.vatRateBase', { base })})`,
      total: t('budgets.summary.total')
    }
  })

  const createPdf = async (document: BudgetDocument): Promise<TCreatedPdf> => {
    const [pdfMake, images] = await Promise.all([loadPdfMake(), loadImages()])
    return pdfMake.createPdf(buildBudgetPdfDefinition(document, images, buildTexts()))
  }

  // Ejecuta una acción con su estado de carga; devuelve null si falla (el error ya se ha mostrado).
  const run = async <T>(action: BudgetPdfAction, task: () => Promise<T>): Promise<T | null> => {
    if (loadingAction.value) return null
    loadingAction.value = action
    try {
      return await task()
    } catch {
      showError('budgets.export.generationError')
      return null
    } finally {
      loadingAction.value = null
    }
  }

  const generateBlob = (document: BudgetDocument) =>
    run('view', async () => (await createPdf(document)).getBlob())

  const download = (document: BudgetDocument) =>
    run('download', async () => {
      await (await createPdf(document)).download(buildBudgetFileName(document))
      return true
    })

  // mailto: no permite adjuntos: se descarga el PDF y se avisa de que hay que adjuntarlo a mano.
  const sendByEmail = (document: BudgetDocument) =>
    run('email', async () => {
      await (await createPdf(document)).download(buildBudgetFileName(document))
      openMailto(
        t('budgets.export.emailSubject', { client: document.clientName }),
        t('budgets.export.emailBody', {
          total: formatCurrency(document.summary.total),
          validUntil: formatInputDate(document.validUntil)
        })
      )
      toast.add({
        title: t('budgets.export.emailToast'),
        color: 'info',
        icon: 'i-lucide-paperclip'
      })
      return true
    })

  return {
    loading,
    loadingAction,
    generateBlob,
    download,
    sendByEmail
  }
}
