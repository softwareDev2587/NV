import { buildUser, buildUsers } from "../domain"
import type { UsersDto } from "./dto"
import type { UsersQuery } from "./queries"
import { USERS_API_PATHS } from "./usersApiPaths"

export const usersRepository = () => {
  const { $api } = useNuxtApp()

  return {
    listUsers: async (query: UsersQuery) => {
      const response = await $api<UsersDto>(USERS_API_PATHS.list, {
        method: 'GET',
        query
      })

      return buildUsers(response)
    }
  }
}
