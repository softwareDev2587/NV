import type { UsersListQuery } from './queries'
import type { UsersListResponseDto } from './dto'
import { buildUser } from '../domain'
import { USERS_API_PATHS } from './usersApiPaths'

export const usersRepository = () => {
    const { $api } = useNuxtApp()

    return {
        list: async (query: UsersListQuery) => {
            const response = await $api<UsersListResponseDto>(USERS_API_PATHS.list, {
                method: 'GET',
                query
            })

            return {
                pagination: response.pagination,
                items: response.items.map(buildUser)
            }
        }
    }
}
