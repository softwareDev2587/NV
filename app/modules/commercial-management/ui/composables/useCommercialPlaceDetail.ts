import type { PlaceInteraction, PlaceInteractions } from '../../domain'
import { commercialManagementRepository, type CreateInteractionCommand } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

export const useCommercialPlaceDetail = () => {
  const place = ref<PlaceInteractions['place'] | null>(null)
  const interactions = ref<PlaceInteraction[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const repository = commercialManagementRepository()
  const { showError } = useErrorToast()

  const fetchPlaceInteractions = async (placeId: string) => {
    loading.value = true
    try {
      const response = await repository.getPlaceInteractions(placeId)
      place.value = response.place
      interactions.value = response.items
    } catch (err) {
      showError(getErrorCode(err))
    } finally {
      loading.value = false
    }
  }

  const createInteraction = async (placeId: string, body: CreateInteractionCommand) => {
    saving.value = true
    try {
      await repository.createInteraction(placeId, body)
      await fetchPlaceInteractions(placeId)
    } catch (err) {
      showError(getErrorCode(err))
      throw err
    } finally {
      saving.value = false
    }
  }

  const updateStatus = async (placeId: string, commercialStatus: string) => {
    try {
      await repository.updatePlaceStatus(placeId, { commercialStatus })
    } catch (err) {
      showError(getErrorCode(err))
      throw err
    }
  }

  return {
    place,
    interactions,
    loading,
    saving,
    fetchPlaceInteractions,
    createInteraction,
    updateStatus
  }
}
