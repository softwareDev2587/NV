// API pública de budgets para otros módulos (recommender). Ver «Dependencias entre módulos» en AGENTS.md
export { buildBudgetCatalogProduct, type BudgetCatalogProduct } from './domain'
export type { BudgetCatalogProductDto } from './infra'
export { useBudgetPreload } from './ui/composables/useBudgetPreload'
