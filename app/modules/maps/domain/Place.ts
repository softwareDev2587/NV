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

export type PinStatus = 'my-client' | 'client' | 'assigned-to-me' | 'assigned-to-other' | 'default'

// Estado del pin según si el lugar es cliente y a quién está asignado
export const getPinStatus = (place: Place, currentUserEmail: string | undefined): PinStatus => {
  const isMyProspect = place.commercialEmail === currentUserEmail

  if (place.isClient && isMyProspect) return 'my-client'
  if (place.isClient) return 'client'
  if (isMyProspect) return 'assigned-to-me'
  if (place.commercialEmail) return 'assigned-to-other'
  return 'default'
}
