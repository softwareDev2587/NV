import { buildUsers, buildUsersRoles } from '../domain'
import type {
  CreateUserCommand,
  UsersChangePasswordCommand,
  UsersUpdateUserCommand
} from './command'
import type * as UsersDto from './dto'
import type { UsersQuery } from './queries'
import { USERS_API_PATHS } from './usersApiPaths'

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
    },
    createUser: async (command: CreateUserCommand) => {
      const formData = new FormData()
      formData.append('id', command.id)
      formData.append('email', command.email)
      formData.append('password', command.password)
      formData.append('name', command.name)
      formData.append('surname', command.surname)
      if (command.surname2) formData.append('surname2', command.surname2)
      formData.append('role', command.role)
      formData.append('status', command.status)
      if (command.phoneNumber) formData.append('phoneNumber', command.phoneNumber)
      if (command.avatar) formData.append('avatar', command.avatar)

      await $api(USERS_API_PATHS.create, {
        method: 'POST',
        body: formData
      })
    },
    changePassword: async (userId: string, command: UsersChangePasswordCommand) => {
      await $api(USERS_API_PATHS.changePassword(userId), {
        method: 'PUT',
        body: command
      })
    },
    updateUser: async (userId: string, command: UsersUpdateUserCommand) => {
      const formData = new FormData()
      formData.append('name', command.name)
      formData.append('surname', command.surname)
      if (command.surname2) formData.append('surname2', command.surname2)
      formData.append('role', command.role)
      formData.append('status', command.status)
      if (command.phoneNumber) formData.append('phoneNumber', command.phoneNumber)
      if (command.avatar) formData.append('avatar', command.avatar)

      await $api(USERS_API_PATHS.update(userId), {
        method: 'PUT',
        body: formData
      })
    }
  }
}
