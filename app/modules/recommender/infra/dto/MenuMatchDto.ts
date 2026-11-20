import type { BudgetCatalogProductDto } from '~/modules/budgets'

export type MenuMatchDto = {
  // Máx. 40, por relevancia
  direct: { product: BudgetCatalogProductDto; dishes: string[] }[]
  // Máx. 15, sin repetir los directos
  suggested: { product: BudgetCatalogProductDto; reason: string }[]
  // Máx. 5, sin repetir directos ni sugeridos; [] sin producto objetivo (SPEC 26)
  alternatives: { product: BudgetCatalogProductDto; reason: string }[]
}
