import type { Client } from '~/modules/clients'
import type { BudgetDetail } from './Budget'
import type { BudgetPriceUnit, BudgetSaleMode } from './BudgetCatalogProduct'
import type { BudgetSummary } from './budgetCalculations'

// Datos del cliente que se pintan en la card del PDF. Se construyen desde el cliente del
// formulario; el detalle del presupuesto solo trae el nombre, así que no siempre estarán todos.
export type BudgetDocumentClient = {
  idClient: number
  name: string
  businessName: string
  cif: string
  address: string
  postalCode: string
  townName: string
  provinceName: string
  phone: string | null
}

export type BudgetDocumentLine = {
  reference: string
  description: string
  saleMode: BudgetSaleMode
  boxes: number
  units: number
  kilos: number
  priceUnit: BudgetPriceUnit
  price: number
  // Nombre de la promoción aplicada, o null
  promotionName: string | null
  discountPercent: number
  discountAmount: number
  vatRate: number
  subtotal: number
}

// Instantánea del presupuesto lista para exportar. No depende de pdfmake ni de Nuxt.
export type BudgetDocument = {
  number: string
  clientName: string
  client: BudgetDocumentClient | null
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

export const buildBudgetDocumentClient = (client: Client): BudgetDocumentClient => ({
  idClient: client.idClient,
  name: client.name,
  businessName: client.businessName,
  cif: client.cif,
  address: client.address,
  postalCode: client.postalCode,
  townName: client.townName,
  provinceName: client.provinceName,
  phone: client.phone
})

// Siempre sale del presupuesto guardado: los importes son los del servidor (RN-25).
export const buildBudgetDocumentFromDetail = (
  detail: BudgetDetail,
  pendingClientName: string,
  client: BudgetDocumentClient | null = null
): BudgetDocument => ({
  number: detail.number,
  clientName: detail.clientName ?? client?.name ?? pendingClientName,
  client,
  commercialName: detail.commercial.fullName,
  date: detail.date,
  validUntil: detail.validUntil,
  attention: detail.attention?.trim() || null,
  lines: detail.lines.map((line) => ({
    reference: line.reference,
    description: line.description,
    saleMode: line.saleMode,
    boxes: line.boxes,
    units: line.units,
    kilos: line.kilos,
    priceUnit: line.priceUnit,
    price: line.price,
    promotionName: line.promotion?.description ?? null,
    discountPercent: line.discountPercent,
    discountAmount: line.discountAmount,
    vatRate: line.vatRate,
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
