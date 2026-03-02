import type { UsersDto } from '../infra/dto'
import { buildUser, type User } from './User'

export type Users = {
  users: User[]
  pagination: {
    total: number
    page: number
    limit: number
  }
  totalByRole: {
    all: number
    active: number
    admin: number
    commercial: number
    coordinator: number
    read_only: number
  }
}

export const buildUsers = (dto: UsersDto): Users => {
  return {
    users: dto.items.map((user) => buildUser(user)),
    pagination: {
      total: dto.pagination.total,
      page: dto.pagination.page,
      limit: dto.pagination.limit
    },
    totalByRole: {
      all: dto.totalByRole.all,
      active: dto.totalByRole.active,
      admin: dto.totalByRole.admin,
      commercial: dto.totalByRole.commercial,
      coordinator: dto.totalByRole.coordinator,
      read_only: dto.totalByRole.read_only
    }
  }
}
