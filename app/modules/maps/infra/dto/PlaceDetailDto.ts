export type PlaceReviewDto = {
  relativePublishTimeDescription: string
  rating: number
  text: string
  author: string
  publishTime: string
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
}
