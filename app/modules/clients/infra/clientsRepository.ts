import { buildClients } from '../domain'
import type { ClientsDto } from './dto'
import type { ClientsQuery } from './queries'
import { CLIENTS_API_PATHS } from './clientsApiPaths'

export const clientsRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getClients: async (query: ClientsQuery) => {
      const response = await $api<ClientsDto>(CLIENTS_API_PATHS.list, {
        method: 'GET',
        query
      })

      return buildClients(response)
    }
  }
}
