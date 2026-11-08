import type { BudgetDetailDto, BudgetDetailLineDto, BudgetListItemDto, BudgetsDto } from '../infra'
import type { BudgetGeneralDiscount, BudgetVatBreakdownRow } from './budgetCalculations'

export type BudgetStatus = 'active' | 'expired'

export type BudgetListItem = {
  id: string
  number: string
  clientName: string | null
  date: string
  validUntil: string
  commercial: { id: string; fullName: string }
  status: BudgetStatus
}

export type Budgets = {
  budgets: BudgetListItem[]
  pagination: { total: number; page: number; limit: number }
}

// Importes guardados por el servidor: no se recalculan (RN-25).
export type BudgetDetailLine = Omit<BudgetDetailLineDto, 'packaging'>

export type BudgetDetailSummary = {
  linesSubtotal: number
  generalDiscount: number
  taxableBase: number
  vat: number
  total: number
  vatBreakdown: BudgetVatBreakdownRow[]
}

export type BudgetDetail = BudgetListItem & {
  attention: string | null
  lines: BudgetDetailLine[]
  generalDiscount: BudgetGeneralDiscount
  summary: BudgetDetailSummary
}

export const buildBudgetListItem = (dto: BudgetListItemDto): BudgetListItem => ({
  id: dto.id,
  number: dto.number,
  clientName: dto.clientName,
  date: dto.date,
  validUntil: dto.validUntil,
  commercial: { id: dto.commercial.id, fullName: dto.commercial.fullName },
  status: dto.status
})

export const buildBudgets = (dto: BudgetsDto): Budgets => ({
  budgets: dto.items.map(buildBudgetListItem),
  pagination: { ...dto.pagination }
})

export const buildBudgetDetail = (dto: BudgetDetailDto): BudgetDetail => ({
  ...buildBudgetListItem(dto),
  attention: dto.attention,
  lines: dto.lines.map(({ packaging: _packaging, ...line }) => ({ ...line })),
  generalDiscount: { percent: dto.generalDiscount.percent, amount: dto.generalDiscount.amount },
  summary: {
    ...dto.summary,
    vatBreakdown: dto.summary.vatBreakdown.map((row) => ({ ...row }))
  }
})
