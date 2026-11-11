import type { PlaceInteraction, PlaceInteractions } from '../../domain'
import { commercialManagementRepository } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

export const useCommercialPlaceDetail = (placeId: MaybeRefOrGetter<string>) => {
  const place = ref<PlaceInteractions['place'] | null>(null)
  const interactions = ref<PlaceInteraction[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const repository = commercialManagementRepository()
  const { showError } = useErrorToast()
  const toast = useToast()
  const { t } = useI18n()

  const { statuses, fetchStatuses, places, fetchPlaces } = useCommercialManagement()

  // El estado y el comercial salen del listado cargado (su página 1), no de un endpoint de detalle
  const currentPlace = computed(() => places.value.find((p) => p.id === toValue(placeId)))
  const currentStatus = computed(() => currentPlace.value?.commercialStatus || '')
  const currentCommercial = computed(() => currentPlace.value?.commercial || null)

  const googleMapsUrl = computed(() => {
    if (!place.value?.address) return '#'
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.value.address)}`
  })

  const fetchPlaceInteractions = async () => {
    loading.value = true
    try {
      const response = await repository.getPlaceInteractions(toValue(placeId))
      place.value = response.place
      interactions.value = response.items
    } catch (err) {
      showError(getErrorCode(err))
    } finally {
      loading.value = false
    }
  }

  const fetchDetail = () => Promise.all([fetchPlaceInteractions(), fetchStatuses(), fetchPlaces()])

  const createInteraction = async (payload: { type: string; comment: string }) => {
    saving.value = true
    try {
      await repository.createInteraction(toValue(placeId), {
        id: crypto.randomUUID(),
        ...payload
      })
      await fetchPlaceInteractions()
    } catch (err) {
      showError(getErrorCode(err))
    } finally {
      saving.value = false
    }
  }

  const updateStatus = async (commercialStatus: string) => {
    try {
      await repository.updatePlaceStatus(toValue(placeId), { commercialStatus })
      await fetchPlaces()
      toast.add({
        title: t('commercialPlaceDetail.statusUpdated'),
        color: 'success'
      })
    } catch (err) {
      showError(getErrorCode(err))
    }
  }

  return {
    place,
    interactions,
    loading,
    saving,
    statuses,
    currentStatus,
    currentCommercial,
    googleMapsUrl,
    fetchDetail,
    createInteraction,
    updateStatus
  }
}
