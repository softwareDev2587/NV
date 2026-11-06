import { productsRepository } from '~/modules/products/infra'
import { buildBudgetCatalog, type BudgetCatalog, type BudgetCategory } from '../domain'
import type { BudgetCatalogDto } from './dto'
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

  // Las categorías son las familias de producto del ERP (siempre reales, también con mocks)
  const getCategories = async (): Promise<BudgetCategory[]> => {
    const families = await productsRepository().getFamilies()

    return families.map((family) => ({ id: family.id, name: family.name }))
  }

  return {
    getCatalog,
    getCategories
  }
}
