import type { BudgetCategoryDto } from '../infra/dto'

export type BudgetCategory = {
  id: string
  name: string
}

export const buildBudgetCategory = (dto: BudgetCategoryDto): BudgetCategory => ({
  id: dto.id,
  name: dto.name
})
