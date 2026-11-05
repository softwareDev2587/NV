import type { BudgetDetailDto, BudgetDetailLineDto, BudgetListItemDto, BudgetsDto } from '../infra'
import type { BudgetGeneralDiscount } from './budgetCalculations'

export type BudgetStatus = 'in_progress' | 'finished'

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

export type BudgetDetailLine = Omit<BudgetDetailLineDto, 'packaging'> & { packaging: string } // null → ''

export type BudgetDetail = BudgetListItem & {
  attention: string | null
  lines: BudgetDetailLine[]
  generalDiscount: BudgetGeneralDiscount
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
  lines: dto.lines.map((line) => ({ ...line, packaging: line.packaging ?? '' })),
  generalDiscount: { percent: dto.generalDiscount.percent, amount: dto.generalDiscount.amount }
})
