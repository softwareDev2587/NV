import type { PlaceMatchDto } from './PlaceMatchDto'

export interface NearbyPlaceCommercialDto {
  name: string
  surname: string
  surname2: string | null
  email: string
}

export interface NearbyPlaceDto {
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
  distance: string
  priceLevel?: string
  commercial?: NearbyPlaceCommercialDto | null
  client?: {
    id: string
    idClient: number
    name: string
  } | null
  match: PlaceMatchDto
}

export interface NearbyPlacesResponseDto {
  places: NearbyPlaceDto[]
}
