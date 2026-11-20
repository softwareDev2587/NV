import { watchDebounced } from '@vueuse/core'
import type { MaybeRefOrGetter } from 'vue'
import type { BudgetCategory } from '../../domain'
import { budgetCatalogRepository, type BudgetCatalogQuery } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

export const ALL_CATEGORIES = 'all'

const CATALOG_PAGE_LIMIT = 20
const SEARCH_DEBOUNCE_MS = 300

// clientId: solo con cliente del listado; sin él el catálogo trae las promociones genéricas.
export const useBudgetCatalog = (clientId?: MaybeRefOrGetter<string | undefined>) => {
  const { showError } = useErrorToast()
  const repository = budgetCatalogRepository()
  const description = ref('')
  const categoryId = ref(ALL_CATEGORIES)
  // Las familias solo cambian con la importación del ERP: se piden una vez por sesión
  const categories = useState<BudgetCategory[]>('budget-catalog-categories', () => [])

  const buildQuery = (page: number, limit: number): BudgetCatalogQuery => {
    const query: BudgetCatalogQuery = { page, limit }
    const normalizedDescription = description.value.trim()

    if (normalizedDescription) query.description = normalizedDescription
    if (categoryId.value !== ALL_CATEGORIES) query.categoryId = categoryId.value

    const currentClientId = toValue(clientId)
    if (currentClientId) query.clientId = currentClientId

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
    if (categories.value.length) return

    try {
      categories.value = await repository.getCategories()
    } catch (err) {
      showError(getErrorCode(err))
    }
  }

  watchDebounced([description, categoryId, () => toValue(clientId)], reset, {
    debounce: SEARCH_DEBOUNCE_MS
  })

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
