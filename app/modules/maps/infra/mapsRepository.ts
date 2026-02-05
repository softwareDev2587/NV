import { buildPlaces, buildPlaceDetail } from "../domain"
import type { NearbyPlacesResponseDto, PlaceDetailDto } from "./dto"
import { MAPS_API_PATHS } from "./mapsApiPaths"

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
    }
  }
}
