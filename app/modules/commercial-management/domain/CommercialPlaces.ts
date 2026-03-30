import type { CommercialPlacesDto } from '../infra/dto/CommercialPlacesDto'
import { buildCommercialPlace, type CommercialPlace } from './CommercialPlace'

export type CommercialPlaces = {
  places: CommercialPlace[]
  pagination: {
    total: number
    page: number
    limit: number
  }
  counters: {
    uncontacted: number
    visited: number
    inNegotiation: number
    closed: number
  }
}

export const buildCommercialPlaces = (dto: CommercialPlacesDto): CommercialPlaces => {
  return {
    places: dto.items.map((place) => buildCommercialPlace(place)),
    pagination: {
      total: dto.pagination.total,
      page: dto.pagination.page,
      limit: dto.pagination.limit
    },
    counters: {
      uncontacted: dto.counters.uncontacted,
      visited: dto.counters.visited,
      inNegotiation: dto.counters.inNegotiation,
      closed: dto.counters.closed
    }
  }
}
