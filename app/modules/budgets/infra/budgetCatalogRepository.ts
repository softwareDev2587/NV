import {
  buildBudgetCatalog,
  buildBudgetCategory,
  type BudgetCatalog,
  type BudgetCategory
} from '../domain'
import type { BudgetCatalogDto, BudgetCategoryDto } from './dto'
import type { BudgetCatalogQuery } from './queries'
import { BUDGETS_API_PATHS } from './budgetsApiPaths'
import { budgetCatalogMock } from './mock/budgetCatalogMock'

export const budgetCatalogRepository = () => {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  // TODO: eliminar la rama de mocks cuando el backend exponga los endpoints de /budgets/catalog
  const useMocks = config.public.useBudgetMocks

  const getCatalog = async (query: BudgetCatalogQuery): Promise<BudgetCatalog> => {
    const response = useMocks
      ? await budgetCatalogMock.getCatalog(query)
      : await $api<BudgetCatalogDto>(BUDGETS_API_PATHS.catalog, {
          method: 'GET',
          query
        })

    return buildBudgetCatalog(response)
  }

  const getCategories = async (): Promise<BudgetCategory[]> => {
    const response = useMocks
      ? await budgetCatalogMock.getCategories()
      : await $api<BudgetCategoryDto[]>(BUDGETS_API_PATHS.categories, {
          method: 'GET'
        })

    return response.map(buildBudgetCategory)
  }

  return {
    getCatalog,
    getCategories
  }
}
