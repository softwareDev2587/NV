import { buildBlacklistResult } from '../domain/BlacklistPlace'
import type { BlacklistResponseDto } from './dto'
import type { BlacklistQuery } from './queries/BlacklistQuery'
import { MAPS_API_PATHS } from './mapsApiPaths'

export const blacklistRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getBlacklist: async (query: BlacklistQuery) => {
      const response = await $api<BlacklistResponseDto>(MAPS_API_PATHS.BLACKLIST, {
        method: 'GET',
        query
      })
      return buildBlacklistResult(response)
    },

    getGlobalBlacklist: async (query: BlacklistQuery) => {
      const response = await $api<BlacklistResponseDto>(MAPS_API_PATHS.BLACKLIST_GLOBAL, {
        method: 'GET',
        query
      })
      return buildBlacklistResult(response)
    },

    assignToBlacklist: async (placeId: string, assign: boolean) => {
      await $api(MAPS_API_PATHS.PLACE_BLACKLIST(placeId), {
        method: 'PUT',
        body: { assign }
      })
    },

    assignToGlobalBlacklist: async (placeId: string, assign: boolean) => {
      await $api(MAPS_API_PATHS.PLACE_BLACKLIST_GLOBAL(placeId), {
        method: 'PUT',
        body: { assign }
      })
    }
  }
}
