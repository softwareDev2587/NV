import type { TCreatedPdf, TDocumentDefinitions } from 'pdfmake/interfaces'
import { BUDGET_VAT_RATE, buildBudgetFileName, type BudgetDocument } from '../../domain'
import { buildBudgetPdfDefinition, type BudgetPdfTexts } from '../pdf/buildBudgetPdfDefinition'
import { formatCurrency } from '~/modules/shared/utils/currency'
import { formatInputDate } from '~/modules/shared/utils/date'

export type BudgetPdfAction = 'view' | 'email' | 'download'

type PdfMake = { createPdf: (definition: TDocumentDefinitions) => TCreatedPdf }

const LOGO_URL = '/company-logo.png'

// Cachés a nivel de módulo: pdfmake (~1 MB con fuentes) y el logo se cargan una vez por sesión.
let pdfMakePromise: Promise<PdfMake> | null = null
let logoPromise: Promise<string> | null = null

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

const loadLogo = (): Promise<string> => {
  if (logoPromise) return logoPromise
  logoPromise = fetch(LOGO_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`No se ha podido cargar ${LOGO_URL}`)
      return response.blob()
    })
    .then(
      (blob) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = () => reject(reader.error)
          reader.readAsDataURL(blob)
        })
    )
  logoPromise.catch(() => (logoPromise = null))
  return logoPromise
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
    number: t('budgets.export.pdfTexts.number'),
    client: t('budgets.export.pdfTexts.client'),
    commercial: t('budgets.export.pdfTexts.commercial'),
    date: t('budgets.export.pdfTexts.date'),
    validUntil: t('budgets.export.pdfTexts.validUntil'),
    attention: t('budgets.export.pdfTexts.attention'),
    columns: {
      product: t('budgets.lines.columns.product'),
      quantity: t('budgets.lines.columns.quantity'),
      packaging: t('budgets.lines.columns.packaging'),
      price: t('budgets.lines.columns.price'),
      erpDiscount: t('budgets.lines.columns.erpDiscount'),
      discountPercent: t('budgets.lines.columns.discountPercent'),
      discountAmount: t('budgets.lines.columns.discountAmount'),
      subtotal: t('budgets.lines.columns.subtotal')
    },
    summary: {
      linesSubtotal: t('budgets.summary.linesSubtotal'),
      generalDiscount: t('budgets.summary.generalDiscount'),
      taxableBase: t('budgets.summary.taxableBase'),
      vat: t('budgets.summary.vat', { rate: BUDGET_VAT_RATE * 100 }),
      total: t('budgets.summary.total')
    }
  })

  const createPdf = async (document: BudgetDocument): Promise<TCreatedPdf> => {
    const [pdfMake, logoDataUrl] = await Promise.all([loadPdfMake(), loadLogo()])
    return pdfMake.createPdf(buildBudgetPdfDefinition(document, logoDataUrl, buildTexts()))
  }

  // Ejecuta una acción con su estado de carga; devuelve null si falla (el error ya se ha mostrado).
  const run = async <T>(action: BudgetPdfAction, task: () => Promise<T>): Promise<T | null> => {
    if (loadingAction.value) return null
    loadingAction.value = action
    try {
      return await task()
    } catch (error) {
      console.error(error)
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
