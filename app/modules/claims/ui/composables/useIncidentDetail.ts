import type { IncidentDetail, IncidentStatus } from '../../domain'
import { incidentRepository } from '../../infra'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useIncidentDetail = () => {
  const { showError } = useErrorToast()
  const { isAdmin } = useAuth()
  const route = useRoute()
  const router = useRouter()

  const incident = ref<IncidentDetail | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const incidentId = computed(() => route.params.id as string)
  const canUpdateStatus = computed(() => isAdmin.value)
  const repository = incidentRepository()

  const showIncidentError = (err: unknown) => {
    const error = err as FetchError<Error>
    const errorCode = error.data?.errorCode
    showError(errorCode ? `claims.incidents.errors.${errorCode}` : '')
  }

  const fetchIncident = async () => {
    loading.value = true
    try {
      incident.value = await repository.getIncidentById(incidentId.value)
    } catch (err) {
      showIncidentError(err)
      await router.push('/incidents')
    } finally {
      loading.value = false
    }
  }

  const updateStatus = async (status: IncidentStatus): Promise<boolean> => {
    saving.value = true
    try {
      incident.value = await repository.updateIncidentStatus(incidentId.value, { status })
      return true
    } catch (err) {
      showIncidentError(err)
      return false
    } finally {
      saving.value = false
    }
  }

  return {
    incident,
    loading,
    saving,
    canUpdateStatus,
    fetchIncident,
    updateStatus
  }
}
