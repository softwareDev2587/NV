import { mapsRepository } from '../../infra'
import type { CommercialListItem, PlaceDetail } from '../../domain'
import { getErrorCode } from '~/modules/shared/utils/errors'

// A partir de esta puntuación un comercial puede validar o rechazar el cliente propuesto
const MIN_MATCH_SCORE_TO_MANAGE_CLIENT = 90
const FORBIDDEN_ERROR_CODE = 'error.nyv.common.forbidden'

export const usePlaceDetail = () => {
  const repository = mapsRepository()
  const toast = useToast()
  const { t } = useI18n()
  const { isAdmin, hasRole } = useAuth()

  const selectedPlace = ref<PlaceDetail | null>(null)
  const loadingDetail = ref(false)
  const loadingAssignment = ref(false)
  const loadingClient = ref(false)
  const commercials = ref<CommercialListItem[]>([])
  const loadingCommercials = ref(false)

  // Mismo toast que antes de la SPEC 23; pasar a useErrorToast cambiaría lo que se ve
  const notifyMapsError = (err: unknown, fallbackKey: string) => {
    const message = (err as { data?: { message?: string } } | undefined)?.data?.message
    toast.add({
      title: t('common.error'),
      description: getErrorCode(err) || message || t(fallbackKey),
      color: 'error'
    })
  }

  const reloadSelectedPlace = async (id: string) => {
    selectedPlace.value = await repository.getPlaceDetail(id)
  }

  // Sin toast: si falla, la página se queda sin datos, como antes (SPEC 23)
  const getPlaceDetail = async (id: string) => {
    loadingDetail.value = true
    try {
      await reloadSelectedPlace(id)
    } catch {
      // Se mantiene el comportamiento anterior: sin aviso
    } finally {
      loadingDetail.value = false
    }
  }

  const notifyAssignment = (assign: boolean) => {
    toast.add({
      title: assign
        ? t('mapsPage.commercial.assignSuccess')
        : t('mapsPage.commercial.unassignSuccess'),
      color: 'success'
    })
  }

  const adminAssignCommercial = async (assign: boolean, userId: string | null) => {
    if (!selectedPlace.value) return

    loadingAssignment.value = true
    try {
      await repository.assignCommercialAdmin(selectedPlace.value.id, assign, userId)
      await reloadSelectedPlace(selectedPlace.value.id)
      notifyAssignment(assign)
    } catch (err) {
      notifyMapsError(err, 'mapsPage.commercial.error')
    } finally {
      loadingAssignment.value = false
    }
  }

  const selfAssignCommercial = async (assign: boolean) => {
    if (!selectedPlace.value) return

    loadingAssignment.value = true
    try {
      await repository.selfAssignCommercial(selectedPlace.value.id, assign)
      await reloadSelectedPlace(selectedPlace.value.id)
      notifyAssignment(assign)
    } catch (err) {
      notifyMapsError(err, 'mapsPage.commercial.error')
    } finally {
      loadingAssignment.value = false
    }
  }

  // El admin desasigna a cualquiera; el comercial solo a sí mismo
  const unassignCommercial = () =>
    isAdmin.value ? adminAssignCommercial(false, null) : selfAssignCommercial(false)

  const toggleClientAssignment = async (
    clientId: string,
    placeId: string,
    isCurrentlyClient: boolean
  ) => {
    if (!selectedPlace.value) return

    loadingClient.value = true
    try {
      await repository.assignPlaceToClient(clientId, isCurrentlyClient ? null : placeId)
      await reloadSelectedPlace(selectedPlace.value.id)

      toast.add({
        title: isCurrentlyClient
          ? t('mapsPage.client.removeSuccess')
          : t('mapsPage.client.assignSuccess'),
        color: 'success'
      })
    } catch (err) {
      notifyMapsError(err, 'mapsPage.client.error')
    } finally {
      loadingClient.value = false
    }
  }

  const fetchCommercials = async () => {
    loadingCommercials.value = true
    try {
      commercials.value = await repository.getCommercials()
    } catch (err) {
      toast.add({
        title: t('common.error'),
        description:
          getErrorCode(err) === FORBIDDEN_ERROR_CODE
            ? t('mapsPage.commercial.forbiddenList')
            : t('mapsPage.commercial.error'),
        color: 'error'
      })
    } finally {
      loadingCommercials.value = false
    }
  }

  const hasMatchCandidate = computed(() => !!selectedPlace.value?.clientId)

  const canManageClient = computed(() => {
    if (!hasMatchCandidate.value) return false
    const score = selectedPlace.value?.matchScore ?? 0
    if (score >= MIN_MATCH_SCORE_TO_MANAGE_CLIENT) return true
    return hasRole(['coordinator', 'admin'])
  })

  const setClientMatch = (isCurrentlyClient: boolean) => {
    const clientId = selectedPlace.value?.clientId
    const placeId = selectedPlace.value?.id
    if (!clientId || !placeId) return
    toggleClientAssignment(clientId, placeId, isCurrentlyClient)
  }

  const validateClient = () => setClientMatch(false)
  const rejectClient = () => setClientMatch(true)

  // Cuerpo del analizador de reseñas: se evalúa en cada envío, con el lugar ya cargado
  const reviewAnalyzerBody = () => ({
    context: {
      reviews: selectedPlace.value?.reviews || [],
      restaurantName: selectedPlace.value?.name || ''
    }
  })

  return {
    selectedPlace,
    loadingDetail,
    loadingAssignment,
    loadingClient,
    commercials,
    loadingCommercials,
    getPlaceDetail,
    adminAssignCommercial,
    selfAssignCommercial,
    unassignCommercial,
    toggleClientAssignment,
    fetchCommercials,
    canManageClient,
    hasMatchCandidate,
    validateClient,
    rejectClient,
    reviewAnalyzerBody
  }
}
