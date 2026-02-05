import type { PlaceDetailDto } from "../infra/dto"

export type PlaceReview = {
  relativePublishTimeDescription: string
  rating: number
  text: string
  author: string
  publishTime: Date
}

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
    reviews: dto.reviews.map(review => ({
      relativePublishTimeDescription: review.relativePublishTimeDescription,
      rating: review.rating,
      text: review.text,
      author: review.author,
      publishTime: new Date(review.publishTime)
    })),
    photos: dto.photos
  }
}
