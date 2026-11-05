import { buildBudgetDetail, buildBudgets, type BudgetDetail, type Budgets } from '../domain'
import type { BudgetDetailDto, BudgetsDto } from './dto'
import type { BudgetsQuery } from './queries'
import { BUDGETS_API_PATHS } from './budgetsApiPaths'
import { budgetsMock } from './mock/budgetsMock'

export const budgetsRepository = () => {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  // TODO: eliminar la rama de mocks cuando el backend exponga GET /budgets y GET /budgets/:id
  const useMocks = config.public.useBudgetMocks

  const getBudgets = async (query: BudgetsQuery): Promise<Budgets> => {
    const response = useMocks
      ? await budgetsMock.getBudgets(query)
      : await $api<BudgetsDto>(BUDGETS_API_PATHS.list, {
          method: 'GET',
          query
        })

    return buildBudgets(response)
  }

  const getBudget = async (id: string): Promise<BudgetDetail> => {
    const response = useMocks
      ? await budgetsMock.getBudget(id)
      : await $api<BudgetDetailDto>(BUDGETS_API_PATHS.detail(id), {
          method: 'GET'
        })

    return buildBudgetDetail(response)
  }

  return {
    getBudgets,
    getBudget
  }
}
