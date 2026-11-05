import { watchDebounced } from '@vueuse/core'
import { buildBudgetCommercialOption } from '../../domain'
import { usersRepository } from '~/modules/users/infra'

const COMMERCIALS_PAGE_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const useBudgetCommercialSelect = () => {
  const repository = usersRepository()
  const searchTerm = ref('')

  const {
    items: commercials,
    page,
    loading,
    hasMore,
    reset,
    loadMore
  } = useInfinitePagination(async (page, limit) => {
    const name = searchTerm.value.trim()
    const response = await repository.getUsers({
      page,
      limit,
      role: 'commercial',
      ...(name && { name })
    })
    return { items: response.users, total: response.pagination.total }
  }, COMMERCIALS_PAGE_LIMIT)

  const options = computed(() => commercials.value.map(buildBudgetCommercialOption))

  // Los comerciales se piden al abrir el desplegable por primera vez.
  const loadIfEmpty = () => {
    if (page.value === 0 && !loading.value) reset()
  }

  watchDebounced(searchTerm, reset, { debounce: SEARCH_DEBOUNCE_MS })

  return {
    options,
    searchTerm,
    loading,
    hasMore,
    loadIfEmpty,
    loadMore
  }
}
