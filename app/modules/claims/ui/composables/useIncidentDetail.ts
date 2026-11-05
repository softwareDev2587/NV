import type { IncidentDetail, IncidentStatus } from '../../domain'
import { incidentRepository } from '../../infra'

export const useIncidentDetail = () => {
  const { showIncidentError } = useIncidentErrorToast()
  const { isAdmin, user } = useAuth()
  const route = useRoute()
  const router = useRouter()

  const incident = ref<IncidentDetail | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const savingComment = ref(false)
  const incidentId = computed(() => route.params.id as string)
  const canUpdateStatus = computed(() => isAdmin.value)
  const canComment = computed(() => isAdmin.value)
  const currentUserId = computed(() => user.value?.id ?? null)
  const repository = incidentRepository()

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

  // Cada mutación de comentarios devuelve el detalle completo actualizado
  const runCommentMutation = async (mutation: () => Promise<IncidentDetail>): Promise<boolean> => {
    savingComment.value = true
    try {
      incident.value = await mutation()
      return true
    } catch (err) {
      showIncidentError(err)
      return false
    } finally {
      savingComment.value = false
    }
  }

  const addComment = (text: string) =>
    runCommentMutation(() => repository.createIncidentComment(incidentId.value, { text }))

  const updateComment = (commentId: string, text: string) =>
    runCommentMutation(() =>
      repository.updateIncidentComment(incidentId.value, commentId, { text })
    )

  const deleteComment = (commentId: string) =>
    runCommentMutation(() => repository.deleteIncidentComment(incidentId.value, commentId))

  return {
    incident,
    loading,
    saving,
    savingComment,
    canUpdateStatus,
    canComment,
    currentUserId,
    fetchIncident,
    updateStatus,
    addComment,
    updateComment,
    deleteComment
  }
}
