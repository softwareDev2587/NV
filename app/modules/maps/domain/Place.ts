import type { NearbyPlacesResponseDto } from "../infra/dto"

export interface Place {
  id: string
  name: string
  address: string
  location: {
    latitude: number
    longitude: number
  }
  rating: number
  userRatingCount: number
  primaryType: string
  types: string[]
  distance: number
  priceLevel?: string
}

export function buildPlaces(dto: NearbyPlacesResponseDto): Place[] {
  return dto.places.map(place => ({
    id: place.id,
    name: place.name,
    address: place.address,
    location: place.location,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    primaryType: place.primaryType,
    types: place.types,
    distance: parseFloat(place.distance),
    priceLevel: place.priceLevel
  }))
}
