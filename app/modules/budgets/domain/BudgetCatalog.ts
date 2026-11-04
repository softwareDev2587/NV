import type { BudgetCatalogDto } from '../infra/dto'
import { buildBudgetCatalogProduct, type BudgetCatalogProduct } from './BudgetCatalogProduct'

export type BudgetCatalog = {
  products: BudgetCatalogProduct[]
  pagination: {
    total: number
    page: number
    limit: number
  }
}

export const buildBudgetCatalog = (dto: BudgetCatalogDto): BudgetCatalog => {
  return {
    products: dto.items.map(buildBudgetCatalogProduct),
    pagination: {
      total: dto.pagination.total,
      page: dto.pagination.page,
      limit: dto.pagination.limit
    }
  }
}
