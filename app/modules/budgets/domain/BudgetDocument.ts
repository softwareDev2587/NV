import type { BudgetClientOption } from './BudgetClientOption'
import type { BudgetLine } from './BudgetLine'
import { calculateLineSubtotal, type BudgetSummary } from './budgetCalculations'

export type BudgetDocumentLine = {
  description: string
  quantity: number
  packaging: string
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
  subtotal: number
}

// Instantánea del presupuesto lista para exportar. No depende de pdfmake ni de Nuxt.
export type BudgetDocument = {
  clientName: string
  date: string // 'YYYY-MM-DD'
  validUntil: string // 'YYYY-MM-DD'
  attention: string | null // null → la fila de contacto no se pinta
  lines: BudgetDocumentLine[]
  summary: Pick<
    BudgetSummary,
    'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'vat' | 'total'
  >
}

export type BuildBudgetDocumentInput = {
  client: BudgetClientOption
  pendingClientName: string
  date: string
  validUntil: string
  attention: string
  lines: BudgetLine[]
  summary: BudgetSummary
}

export const buildBudgetDocument = (input: BuildBudgetDocumentInput): BudgetDocument => {
  const { linesSubtotal, generalDiscount, taxableBase, vat, total } = input.summary

  return {
    clientName: input.client.type === 'client' ? input.client.client.name : input.pendingClientName,
    date: input.date,
    validUntil: input.validUntil,
    attention: input.attention.trim() || null,
    lines: input.lines.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      packaging: line.packaging,
      price: line.price,
      erpDiscountPercent: line.erpDiscountPercent,
      discountPercent: line.discountPercent,
      discountAmount: line.discountAmount,
      subtotal: calculateLineSubtotal(line)
    })),
    summary: { linesSubtotal, generalDiscount, taxableBase, vat, total }
  }
}

// Minúsculas, sin tildes y con guiones: «Pendiente de alta» → 'pendiente-de-alta'.
const slugify = (value: string): string => {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const buildBudgetFileName = (document: BudgetDocument): string => {
  const client = slugify(document.clientName)
  return client ? `presupuesto-${client}-${document.date}.pdf` : `presupuesto-${document.date}.pdf`
}
