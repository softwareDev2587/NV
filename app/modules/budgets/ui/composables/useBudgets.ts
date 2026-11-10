import type { Budgets, BudgetStatus } from '../../domain'
import { budgetsRepository } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

export const useBudgets = () => {
  const budgets = ref<Budgets['budgets']>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const q = ref('')
  const statusFilter = ref<BudgetStatus | 'all'>('all')
  const repository = budgetsRepository()
  const { showError } = useErrorToast()

  const fetchBudgets = async () => {
    loading.value = true
    try {
      const response = await repository.getBudgets({
        page: page.value,
        limit: limit.value,
        search: q.value.trim() || undefined,
        status: statusFilter.value === 'all' ? undefined : statusFilter.value
      })

      budgets.value = response.budgets
      total.value = response.pagination.total
      page.value = response.pagination.page
      limit.value = response.pagination.limit
    } catch (err) {
      showError(getErrorCode(err))
    } finally {
      loading.value = false
    }
  }

  const { changePage, changeLimit } = usePaginatedList({
    page,
    limit,
    filters: q,
    fetch: fetchBudgets
  })

  watch(statusFilter, () => {
    page.value = 1
    fetchBudgets()
  })

  return {
    budgets,
    total,
    page,
    limit,
    loading,
    q,
    statusFilter,
    fetchBudgets,
    changePage,
    changeLimit
  }
}
