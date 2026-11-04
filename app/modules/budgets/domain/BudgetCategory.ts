import type { BudgetCategoryDto } from '../infra/dto'

export type BudgetCategory = {
  id: string
  name: string
}

export const buildBudgetCategory = (dto: BudgetCategoryDto): BudgetCategory => {
  return {
    id: dto.id,
    name: dto.name
  }
}
