import type { NearbyPlacesResponseDto } from '../infra/dto'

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
  commercialName: string | null
  commercialEmail: string | null
  matchScore: number
  matchStatus: 'AUTO_MATCH' | 'POSSIBLE_MATCH' | 'NO_MATCH'
  clientId: string | null
  clientName: string | null
  isClient: boolean
  photos?: {
    name: string
    widthPx: number
    heightPx: number
    authorAttributions: {
      displayName: string
      uri: string
      photoUri: string
    }[]
    photo_reference?: string
  }[]
  reviews?: {
    name: string
    relativePublishTimeDescription: string
    rating: number
    text: {
      text: string
      languageCode: string
    }
    originalText: {
      text: string
      languageCode: string
    }
    authorAttribution: {
      displayName: string
      uri: string
      photoUri: string
    }
    publishTime: string
  }[]
}

export function buildPlaces(dto: NearbyPlacesResponseDto): Place[] {
  return dto.places.map((place) => ({
    id: place.id,
    name: place.name,
    address: place.address,
    location: place.location,
    rating: place.rating,
    userRatingCount: place.userRatingCount,
    primaryType: place.primaryType,
    types: place.types,
    distance: parseFloat(place.distance),
    priceLevel: place.priceLevel,
    commercialName: place.commercial
      ? `${place.commercial.name} ${place.commercial.surname}${place.commercial.surname2 ? ` ${place.commercial.surname2}` : ''}`
      : null,
    commercialEmail: place.commercial?.email ?? null,
    matchScore: place.match?.score ?? 0,
    matchStatus: place.match?.status ?? 'NO_MATCH',
    clientId: place.client?.id ?? place.match?.clientId ?? null,
    clientName: place.client?.name ?? place.match?.clientName ?? null,
    isClient: !!place.client
  }))
}
