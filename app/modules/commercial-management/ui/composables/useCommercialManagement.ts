import type { CommercialPlaces } from '../../domain'
import {
  commercialManagementRepository,
  type CommercialPlacesQuery,
  type CreateInteractionCommand
} from '../../infra'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useCommercialManagement = () => {
  const places = ref<CommercialPlaces['places']>([])
  const counters = ref<CommercialPlaces['counters']>({
    uncontacted: 0,
    visited: 0,
    inNegotiation: 0,
    closed: 0
  })
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const q = ref('')
  const statusFilter = ref<string>('all')
  const statuses = ref<string[]>([])
  const repository = commercialManagementRepository()
  const { showError } = useErrorToast()

  const fetchPlaces = async (query?: Partial<CommercialPlacesQuery>) => {
    loading.value = true
    try {
      const response = await repository.getPlacesAssigned({
        page: page.value,
        limit: limit.value,
        name: q.value || undefined,
        commercialStatus: statusFilter.value === 'all' ? undefined : statusFilter.value,
        ...query
      })

      places.value = response.places
      counters.value = response.counters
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

  const fetchStatuses = async () => {
    try {
      const response = await repository.getPlaceStatuses()
      statuses.value = response
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    }
  }

  let searchTimeout: NodeJS.Timeout
  watch(q, () => {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      page.value = 1
      fetchPlaces()
    }, 300)
  })

  watch(statusFilter, () => {
    page.value = 1
    fetchPlaces()
  })

  const createInteraction = async (placeId: string, body: CreateInteractionCommand) => {
    try {
      await repository.createInteraction(placeId, body)
      await fetchPlaces()
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
      throw err
    }
  }

  return {
    places,
    counters,
    statuses,
    total,
    page,
    limit,
    loading,
    q,
    statusFilter,
    fetchPlaces,
    fetchStatuses,
    createInteraction
  }
}
