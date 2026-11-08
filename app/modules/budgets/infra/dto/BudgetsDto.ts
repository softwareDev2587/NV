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
  description: string
  packaging: string | null
  quantity: number
  price: number
  erpDiscountPercent: number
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
