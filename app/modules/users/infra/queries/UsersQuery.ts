import type { UserRoleDto, UserStatusDto } from "../dto"

export type UsersQuery = {
  page?: number
  limit?: number
  name?: string
  surname?: string
  surname2?: string
  status?: UserStatusDto,
  role?: UserRoleDto
}
