import type { Incident, IncidentStatus } from '../../domain'
import { incidentRepository, type IncidentsQuery } from '../../infra'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useIncidents = () => {
  const { showError } = useErrorToast()
  const incidents = ref<Incident[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)
  const client = ref('')
  const phoneNumber = ref('')
  const dateFrom = ref('')
  const dateTo = ref('')
  const statusFilter = ref<IncidentStatus | 'all'>('all')
  const repository = incidentRepository()

  const buildQuery = (): IncidentsQuery => {
    return {
      page: page.value,
      limit: limit.value,
      client: client.value.trim() || undefined,
      phoneNumber: phoneNumber.value.trim() || undefined,
      dateFrom: dateFrom.value || undefined,
      dateTo: dateTo.value || undefined,
      status: statusFilter.value === 'all' ? undefined : statusFilter.value
    }
  }

  const showIncidentError = (err: unknown) => {
    const error = err as FetchError<Error>
    const errorCode = error.data?.errorCode
    showError(errorCode ? `claims.incidents.errors.${errorCode}` : '')
  }

  const fetchIncidents = async () => {
    loading.value = true
    try {
      const response = await repository.getIncidents(buildQuery())

      incidents.value = response.incidents
      total.value = response.pagination.total
      page.value = response.pagination.page
      limit.value = response.pagination.limit
    } catch (err) {
      showIncidentError(err)
    } finally {
      loading.value = false
    }
  }

  let filtersTimeout: NodeJS.Timeout
  watch([client, phoneNumber, dateFrom, dateTo, statusFilter], () => {
    clearTimeout(filtersTimeout)
    filtersTimeout = setTimeout(() => {
      page.value = 1
      fetchIncidents()
    }, 300)
  })

  return {
    incidents,
    total,
    page,
    limit,
    loading,
    client,
    phoneNumber,
    dateFrom,
    dateTo,
    statusFilter,
    fetchIncidents
  }
}
