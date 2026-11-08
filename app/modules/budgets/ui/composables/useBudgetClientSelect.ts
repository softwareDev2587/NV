import { watchDebounced } from '@vueuse/core'
import { buildBudgetClientOption } from '../../domain'
import { clientsRepository } from '~/modules/clients/infra'

const CLIENTS_PAGE_LIMIT = 10
const SEARCH_DEBOUNCE_MS = 300

export const useBudgetClientSelect = () => {
  const repository = clientsRepository()
  const searchTerm = ref('')

  const {
    items: clients,
    page,
    loading,
    hasMore,
    reset,
    loadMore
  } = useInfinitePagination(async (page, limit) => {
    const name = searchTerm.value.trim()
    const response = await repository.getClients({ page, limit, ...(name && { name }) })
    return { items: response.clients, total: response.pagination.total }
  }, CLIENTS_PAGE_LIMIT)

  const options = computed(() => clients.value.map(buildBudgetClientOption))

  // Los clientes se piden al abrir el desplegable por primera vez.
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
