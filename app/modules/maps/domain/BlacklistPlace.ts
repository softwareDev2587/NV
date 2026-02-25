import type { BlacklistPlaceDto, BlacklistResponseDto } from '../infra/dto'

export type BlacklistPlace = {
  id: string
  name: string
  type: string
  address: string
  rating: number
  userRatingCount: number
  createdAt: Date
}

export type BlacklistResult = {
  items: BlacklistPlace[]
  pagination: { total: number; page: number; limit: number }
}

export const buildBlacklistPlace = (dto: BlacklistPlaceDto): BlacklistPlace => ({
  id: dto.id,
  name: dto.name,
  type: dto.type,
  address: dto.address,
  rating: dto.rating,
  userRatingCount: dto.userRatingCount,
  createdAt: new Date(dto.createdAt)
})

export const buildBlacklistResult = (dto: BlacklistResponseDto): BlacklistResult => ({
  items: dto.items.map(buildBlacklistPlace),
  pagination: dto.pagination
})
