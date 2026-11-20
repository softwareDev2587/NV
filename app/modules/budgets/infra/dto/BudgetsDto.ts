import type { BudgetPriceUnitDto, BudgetSaleModeDto } from './BudgetCatalogDto'

export type BudgetStatusDto = 'active' | 'expired'

export type BudgetListItemDto = {
  id: string
  number: string // 'PRE-2026-0001'
  clientName: string | null
  date: string // 'YYYY-MM-DD'
  validUntil: string // 'YYYY-MM-DD'
  commercial: { id: string; fullName: string }
  status: BudgetStatusDto
}

export type BudgetsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: BudgetListItemDto[]
}

export type BudgetDetailLineDto = {
  productId: string
  reference: string
  description: string
  packaging: string | null
  saleMode: BudgetSaleModeDto
  // Lo que se tecleó: piezas (K), cajas (C) o unidades (U)
  quantity: number
  unitsPerBox: number | null
  // Calculados con la ficha al guardar
  boxes: number
  units: number
  kilos: number
  priceUnit: BudgetPriceUnitDto
  // De dónde salió el precio propuesto al guardar
  priceSource: 'rate' | 'special' | 'promotion'
  // Null en presupuestos anteriores
  referencePrice: number | null
  // Promoción aplicada (descuento en € por kg o por unidad), o null
  promotion: { code: string; description: string; discount: number } | null
  price: number
  discountPercent: number
  discountAmount: number
  vatRate: number
  subtotal: number // tras los descuentos de línea, antes del general
  generalDiscountShare: number
  taxableBase: number
  vat: number
}

export type BudgetVatBreakdownDto = {
  vatRate: number
  taxableBase: number
  vat: number
  total: number
}

export type BudgetDetailDto = BudgetListItemDto & {
  attention: string | null
  lines: BudgetDetailLineDto[]
  generalDiscount: { percent: number; amount: number }
  summary: {
    linesSubtotal: number
    generalDiscount: number
    taxableBase: number
    vat: number
    total: number
    vatBreakdown: BudgetVatBreakdownDto[]
  }
}
