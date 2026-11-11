import { buildCommercialPlaces, buildPlaceInteractions, type PlaceInteractions } from '../domain'
import type * as Dto from './dto'
import type { CreateInteractionCommand, UpdatePlaceStatusCommand } from './command'
import type { CommercialPlacesQuery } from './queries'
import { COMMERCIAL_MANAGEMENT_API_PATHS } from './commercialManagementApiPaths'

export const commercialManagementRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getPlacesAssigned: async (query: CommercialPlacesQuery) => {
      const response = await $api<Dto.CommercialPlacesDto>(
        COMMERCIAL_MANAGEMENT_API_PATHS.placesAssigned,
        {
          method: 'GET',
          query
        }
      )

      return buildCommercialPlaces(response)
    },
    getPlaceStatuses: async () => {
      const response = await $api<Dto.PlaceStatusesDto>(
        COMMERCIAL_MANAGEMENT_API_PATHS.placeStatuses,
        {
          method: 'GET'
        }
      )

      return response.items
    },
    createInteraction: async (placeId: string, body: CreateInteractionCommand) => {
      await $api(COMMERCIAL_MANAGEMENT_API_PATHS.placeInteractions(placeId), {
        method: 'POST',
        body
      })
    },
    getPlaceInteractions: async (placeId: string): Promise<PlaceInteractions> => {
      const response = await $api<Dto.PlaceInteractionsDto>(
        COMMERCIAL_MANAGEMENT_API_PATHS.placeInteractions(placeId),
        {
          method: 'GET'
        }
      )

      return buildPlaceInteractions(response)
    },
    updatePlaceStatus: async (placeId: string, body: UpdatePlaceStatusCommand) => {
      await $api(COMMERCIAL_MANAGEMENT_API_PATHS.placeStatus(placeId), {
        method: 'PUT',
        body
      })
    }
  }
}
