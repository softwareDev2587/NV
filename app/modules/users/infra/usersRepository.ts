import { buildUsers, buildUsersRoles } from "../domain"
import * as UsersDto from "./dto"
import type { UsersQuery } from "./queries"
import { USERS_API_PATHS } from "./usersApiPaths"

export const usersRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getUsers: async (query: UsersQuery) => {
      const response = await $api<UsersDto.UsersDto>(USERS_API_PATHS.list, {
        method: 'GET',
        query
      })

      return buildUsers(response)
    },
    getRoles: async () => {
      const response = await $api<UsersDto.UserRolesDto>(USERS_API_PATHS.roles, {
        method: 'GET'
      })

      return buildUsersRoles(response)
    }
  }
}
