import type { Budgets } from '../../domain'
import { budgetsRepository, type BudgetStatusDto } from '../../infra'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useBudgets = () => {
  const budgets = ref<Budgets['budgets']>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const q = ref('')
  const statusFilter = ref<BudgetStatusDto | 'all'>('all')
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
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  let searchTimeout: NodeJS.Timeout
  watch(q, () => {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      page.value = 1
      fetchBudgets()
    }, 300)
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
    fetchBudgets
  }
}
