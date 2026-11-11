import type { CommercialListItemDto, PlaceDetailDto } from '../infra/dto'

export type PlaceReview = {
  relativePublishTimeDescription: string
  rating: number
  text: string
  author: string
  publishTime: Date
}

export type PlaceCommercial = {
  id: string
  name: string
  email: string
}

export type CommercialListItem = {
  id: string
  fullName: string
  email: string
}

export const buildCommercialListItem = (dto: CommercialListItemDto): CommercialListItem => ({
  id: dto.id,
  fullName: `${dto.name} ${dto.surname}${dto.surname2 ? ` ${dto.surname2}` : ''}`,
  email: dto.email
})

export type PlaceDetail = {
  id: string
  name: string
  phone: string
  address: string
  rating: number
  googleMapsUri: string
  priceLevel: string
  userRatingCount: number
  description: string
  location: {
    latitude: number
    longitude: number
  }
  primaryType: string
  reviews: PlaceReview[]
  photos: string[]
  commercial: PlaceCommercial | null
  matchScore: number
  matchStatus: 'AUTO_MATCH' | 'POSSIBLE_MATCH' | 'NO_MATCH'
  matchReasons: string[]
  clientId: string | null
  clientName: string | null
  isClient: boolean
}

export const buildPlaceDetail = (dto: PlaceDetailDto): PlaceDetail => {
  return {
    id: dto.id,
    name: dto.name,
    phone: dto.phone,
    address: dto.address,
    rating: dto.rating,
    googleMapsUri: dto.googleMapsUri,
    priceLevel: dto.priceLevel,
    userRatingCount: dto.userRatingCount,
    description: dto.description,
    location: dto.location,
    primaryType: dto.type,
    reviews: dto.reviews.map((review) => ({
      relativePublishTimeDescription: review.relativePublishTimeDescription,
      rating: review.rating,
      text: review.text,
      author: review.author,
      publishTime: new Date(review.publishTime)
    })),
    photos: dto.photos,
    commercial: dto.commercial
      ? { id: dto.commercial.id, name: dto.commercial.name, email: dto.commercial.email }
      : null,
    matchScore: dto.match?.score ?? 0,
    matchStatus: dto.match?.status ?? 'NO_MATCH',
    matchReasons: dto.match?.reasons ?? [],
    clientId: dto.client?.id ?? dto.match?.clientId ?? null,
    clientName: dto.client?.name ?? dto.match?.clientName ?? null,
    isClient: !!dto.client
  }
}
