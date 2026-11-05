import type { BudgetDetail } from './Budget'
import type { BudgetClientOption } from './BudgetClientOption'
import type { BudgetLine } from './BudgetLine'
import {
  calculateBudgetTotals,
  calculateLineSubtotal,
  type BudgetSummary
} from './budgetCalculations'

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
  number: string | null // null desde el formulario: el presupuesto aún no se guarda
  clientName: string
  commercialName: string | null // null hasta que el formulario tenga comercial (SPEC 09)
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
  number?: string | null
  commercialName?: string | null
}

export const buildBudgetDocument = (input: BuildBudgetDocumentInput): BudgetDocument => {
  const { linesSubtotal, generalDiscount, taxableBase, vat, total } = input.summary

  return {
    number: input.number ?? null,
    clientName: input.client.type === 'client' ? input.client.client.name : input.pendingClientName,
    commercialName: input.commercialName ?? null,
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

export const buildBudgetDocumentFromDetail = (
  detail: BudgetDetail,
  pendingClientName: string
): BudgetDocument => {
  const lines = detail.lines.map((line) => ({
    description: line.description,
    quantity: line.quantity,
    packaging: line.packaging,
    price: line.price,
    erpDiscountPercent: line.erpDiscountPercent,
    discountPercent: line.discountPercent,
    discountAmount: line.discountAmount,
    subtotal: calculateLineSubtotal(line)
  }))
  const linesSubtotal = lines.reduce((sum, line) => sum + line.subtotal, 0)

  return {
    number: detail.number,
    clientName: detail.clientName ?? pendingClientName,
    commercialName: detail.commercial.fullName,
    date: detail.date,
    validUntil: detail.validUntil,
    attention: detail.attention?.trim() || null,
    lines,
    summary: calculateBudgetTotals(linesSubtotal, detail.generalDiscount)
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
  const parts = [
    'presupuesto',
    document.number ? slugify(document.number) : '',
    slugify(document.clientName),
    document.date
  ]
  return `${parts.filter(Boolean).join('-')}.pdf`
}
