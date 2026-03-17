import type { PlaceMatchDto } from './PlaceMatchDto'

export type PlaceReviewDto = {
  relativePublishTimeDescription: string
  rating: number
  text: string
  author: string
  publishTime: string
}

export type PlaceCommercialDto = {
  id: string
  name: string
  email: string
}

export type CommercialListItemDto = {
  id: string
  name: string
  surname: string
  surname2: string | null
  email: string
  status: string
}

export type CommercialsResponseDto = {
  items: CommercialListItemDto[]
}

export type PlaceDetailDto = {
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
  type: string
  reviews: PlaceReviewDto[]
  photos: string[]
  commercial: PlaceCommercialDto | null
  client: {
    id: string
    idClient: number
    name: string
  } | null
  match: PlaceMatchDto
}
