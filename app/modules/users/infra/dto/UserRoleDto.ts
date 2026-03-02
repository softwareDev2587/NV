export type UserRolesDto = {
  items: UserRoleDto[]
}

export type UserRoleDto = 'admin' | 'commercial' | 'read_only' | 'coordinator'
