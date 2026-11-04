import { watchDebounced } from '@vueuse/core'
import type { FetchError } from 'ofetch'
import type { BudgetCategory } from '../../domain'
import { budgetCatalogRepository, type BudgetCatalogQuery } from '../../infra'
import type { Error } from '~/modules/shared/infra/Error'

export const ALL_CATEGORIES = 'all'

const CATALOG_PAGE_LIMIT = 20
const SEARCH_DEBOUNCE_MS = 300

export const useBudgetCatalog = () => {
  const { showError } = useErrorToast()
  const repository = budgetCatalogRepository()
  const description = ref('')
  const categoryId = ref(ALL_CATEGORIES)
  const categories = ref<BudgetCategory[]>([])

  const buildQuery = (page: number, limit: number): BudgetCatalogQuery => {
    const query: BudgetCatalogQuery = { page, limit }
    const normalizedDescription = description.value.trim()

    if (normalizedDescription) query.description = normalizedDescription
    if (categoryId.value !== ALL_CATEGORIES) query.categoryId = categoryId.value

    return query
  }

  const {
    items: products,
    loading,
    hasMore,
    reset,
    loadMore
  } = useInfinitePagination(async (page, limit) => {
    const response = await repository.getCatalog(buildQuery(page, limit))
    return { items: response.products, total: response.pagination.total }
  }, CATALOG_PAGE_LIMIT)

  const fetchCategories = async () => {
    try {
      categories.value = await repository.getCategories()
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    }
  }

  watchDebounced([description, categoryId], reset, { debounce: SEARCH_DEBOUNCE_MS })

  return {
    products,
    categories,
    description,
    categoryId,
    loading,
    hasMore,
    fetchCatalog: reset,
    fetchCategories,
    loadMore
  }
}
