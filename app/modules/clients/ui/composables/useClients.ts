import type { Clients } from '../../domain'
import { clientsRepository, type ClientsQuery } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

export const useClients = () => {
  const { showError } = useErrorToast()
  const clients = ref<Clients['clients']>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const repository = clientsRepository()

  const emptyFilters = () => ({
    idClient: '',
    name: '',
    businessName: '',
    cif: '',
    phone: '',
    address: '',
    townName: '',
    provinceName: '',
    postalCode: '',
    countryName: ''
  })

  const filters = reactive(emptyFilters())

  const clearFilters = () => Object.assign(filters, emptyFilters())

  const buildQuery = (): ClientsQuery => {
    const query: ClientsQuery = {
      page: page.value,
      limit: limit.value
    }
    for (const [key, value] of Object.entries(filters)) {
      if (!value) continue
      if (key === 'idClient') {
        const parsed = Number(value)
        if (Number.isInteger(parsed) && parsed > 0) query.idClient = parsed
        continue
      }
      ;(query as Record<string, unknown>)[key] = value
    }
    return query
  }

  const fetchClients = async () => {
    loading.value = true
    try {
      const response = await repository.getClients(buildQuery())

      clients.value = response.clients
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
    filters: filters,
    fetch: fetchClients
  })

  return {
    clients,
    total,
    page,
    limit,
    loading,
    filters,
    clearFilters,
    fetchClients,
    changePage,
    changeLimit
  }
}
