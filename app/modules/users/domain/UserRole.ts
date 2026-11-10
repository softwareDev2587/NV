import type { UserRoleDto, UserRolesDto } from '../infra/dto'

export type UserRole = 'admin' | 'commercial' | 'read_only' | 'coordinator'

export const buildUserRole = (role: UserRoleDto) => {
  return role
}

export const buildUsersRoles = (roles: UserRolesDto) => {
  return roles.items.map(buildUserRole)
}
