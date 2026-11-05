export type BudgetStatusDto = 'in_progress' | 'finished'

export type BudgetListItemDto = {
  id: string
  number: string // 'PRE-2026-0001'
  clientName: string | null // null = cliente «Pendiente de alta»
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
}

export type BudgetDetailDto = BudgetListItemDto & {
  attention: string | null
  lines: BudgetDetailLineDto[]
  generalDiscount: { percent: number; amount: number }
}
