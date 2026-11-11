import {
  buildBudgetCatalog,
  buildBudgetCategory,
  type BudgetCatalog,
  type BudgetCategory
} from '../domain'
import type { BudgetCatalogDto, BudgetCategoryDto } from './dto'
import type { BudgetCatalogQuery } from './queries'
import { BUDGETS_API_PATHS } from './budgetsApiPaths'

export const budgetCatalogRepository = () => {
  const { $api } = useNuxtApp()

  const getCatalog = async (query: BudgetCatalogQuery): Promise<BudgetCatalog> => {
    const response = await $api<BudgetCatalogDto>(BUDGETS_API_PATHS.catalog, {
      method: 'GET',
      query
    })

    return buildBudgetCatalog(response)
  }

  // Solo familias con productos presupuestables
  const getCategories = async (): Promise<BudgetCategory[]> => {
    const response = await $api<BudgetCategoryDto[]>(BUDGETS_API_PATHS.categories, {
      method: 'GET'
    })

    return response.map((category) => buildBudgetCategory(category))
  }

  return {
    getCatalog,
    getCategories
  }
}
