export type BlacklistPlaceDto = {
  id: string
  name: string
  type: string
  address: string
  rating: number
  userRatingCount: number
  createdAt: string
}

export type BlacklistResponseDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: BlacklistPlaceDto[]
}
