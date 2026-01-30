import { buildPlaces } from "../domain"
import type { NearbyPlacesResponseDto } from "./dto"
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
    }
  }
}
