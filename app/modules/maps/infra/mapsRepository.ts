import { buildPlaces, buildPlaceDetail } from '../domain'
import type { CommercialListItem } from '../domain/PlaceDetail'
import type { NearbyPlacesResponseDto, PlaceDetailDto, CommercialsResponseDto } from './dto'
import { MAPS_API_PATHS } from './mapsApiPaths'

export const mapsRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getNearbyPlaces: async (latitude: number, longitude: number, radius: number) => {
      const response = await $api<NearbyPlacesResponseDto>(MAPS_API_PATHS.NEARBY, {
        method: 'GET',
        query: { latitude, longitude, radius }
      })

      return buildPlaces(response)
    },

    getPlaceDetail: async (id: string) => {
      const response = await $api<PlaceDetailDto>(`${MAPS_API_PATHS.PLACE_DETAIL}/${id}`, {
        method: 'GET'
      })

      return buildPlaceDetail(response)
    },

    assignCommercialAdmin: async (placeId: string, assign: boolean, userId: string | null) => {
      await $api(`${MAPS_API_PATHS.PLACE_COMMERCIAL}/${placeId}/commercial/admin`, {
        method: 'PUT',
        body: { assign, userId }
      })
    },

    selfAssignCommercial: async (placeId: string, assign: boolean) => {
      await $api(`${MAPS_API_PATHS.PLACE_COMMERCIAL}/${placeId}/commercial`, {
        method: 'PUT',
        body: { assign }
      })
    },

    assignPlaceToClient: async (clientId: string, placeId: string | null) => {
      await $api(MAPS_API_PATHS.CLIENT_PLACE(clientId), {
        method: 'PUT',
        body: { placeId }
      })
    },

    getCommercials: async (): Promise<CommercialListItem[]> => {
      const response = await $api<CommercialsResponseDto>(MAPS_API_PATHS.COMMERCIALS, {
        method: 'GET'
      })

      return response.items.map((dto) => ({
        id: dto.id,
        fullName: `${dto.name} ${dto.surname}${dto.surname2 ? ` ${dto.surname2}` : ''}`,
        email: dto.email
      }))
    }
  }
}
