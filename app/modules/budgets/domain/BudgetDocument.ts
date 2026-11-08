import type { BudgetDetail } from './Budget'
import type { BudgetSummary } from './budgetCalculations'

export type BudgetDocumentLine = {
  description: string
  quantity: number
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
  subtotal: number
}

// Instantánea del presupuesto lista para exportar. No depende de pdfmake ni de Nuxt.
export type BudgetDocument = {
  number: string
  clientName: string
  commercialName: string
  date: string // 'YYYY-MM-DD'
  validUntil: string // 'YYYY-MM-DD'
  attention: string | null // null → la fila de contacto no se pinta
  lines: BudgetDocumentLine[]
  summary: Pick<
    BudgetSummary,
    'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'vat' | 'total' | 'vatBreakdown'
  >
}

// Siempre sale del presupuesto guardado: los importes son los del servidor (RN-25).
export const buildBudgetDocumentFromDetail = (
  detail: BudgetDetail,
  pendingClientName: string
): BudgetDocument => ({
  number: detail.number,
  clientName: detail.clientName ?? pendingClientName,
  commercialName: detail.commercial.fullName,
  date: detail.date,
  validUntil: detail.validUntil,
  attention: detail.attention?.trim() || null,
  lines: detail.lines.map((line) => ({
    description: line.description,
    quantity: line.quantity,
    price: line.price,
    erpDiscountPercent: line.erpDiscountPercent,
    discountPercent: line.discountPercent,
    discountAmount: line.discountAmount,
    subtotal: line.subtotal
  })),
  summary: { ...detail.summary }
})

// Minúsculas, sin tildes y con guiones: «Frutas García» → 'frutas-garcia'.
const slugify = (value: string): string => {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const buildBudgetFileName = (document: BudgetDocument): string => {
  const parts = [
    'presupuesto',
    slugify(document.number),
    slugify(document.clientName),
    document.date
  ]
  return `${parts.filter(Boolean).join('-')}.pdf`
}
