import { buildBudgetDetail, buildBudgets, type BudgetDetail, type Budgets } from '../domain'
import type { BudgetDetailDto, BudgetsDto } from './dto'
import type { CreateBudgetCommand } from './command'
import type { BudgetsQuery } from './queries'
import { BUDGETS_API_PATHS } from './budgetsApiPaths'

export const budgetsRepository = () => {
  const { $api } = useNuxtApp()

  const getBudgets = async (query: BudgetsQuery): Promise<Budgets> => {
    const response = await $api<BudgetsDto>(BUDGETS_API_PATHS.list, {
      method: 'GET',
      query
    })

    return buildBudgets(response)
  }

  const getBudget = async (id: string): Promise<BudgetDetail> => {
    const response = await $api<BudgetDetailDto>(BUDGETS_API_PATHS.detail(id), {
      method: 'GET'
    })

    return buildBudgetDetail(response)
  }

  const createBudget = async (command: CreateBudgetCommand): Promise<BudgetDetail> => {
    const response = await $api<BudgetDetailDto>(BUDGETS_API_PATHS.list, {
      method: 'POST',
      body: command
    })

    return buildBudgetDetail(response)
  }

  return {
    getBudgets,
    getBudget,
    createBudget
  }
}
