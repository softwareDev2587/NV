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
}

export interface NearbyPlacesResponseDto {
  places: NearbyPlaceDto[]
}
