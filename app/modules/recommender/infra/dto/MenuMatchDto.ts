import type { BudgetCatalogProductDto } from '~/modules/budgets/infra/dto'

export type MenuMatchDto = {
  // Máx. 40, por relevancia
  direct: { product: BudgetCatalogProductDto; dishes: string[] }[]
  // Máx. 15, sin repetir los directos
  suggested: { product: BudgetCatalogProductDto; reason: string }[]
}
