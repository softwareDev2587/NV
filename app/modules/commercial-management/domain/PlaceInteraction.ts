import type { PlaceInteractionDto, PlaceInteractionsDto } from '../infra/dto/CommercialPlacesDto'

export type PlaceInteraction = {
  type: string
  comment: string
  createdAt: string
  commercial: {
    id: string
    name: string
    surname: string
    email: string
  }
}

export type PlaceInteractions = {
  place: {
    id: string
    name: string
    address: string
  }
  items: PlaceInteraction[]
}

export const buildPlaceInteraction = (dto: PlaceInteractionDto): PlaceInteraction => {
  return {
    type: dto.type,
    comment: dto.comment,
    createdAt: dto.createdAt,
    commercial: {
      id: dto.commercial.id,
      name: dto.commercial.name,
      surname: dto.commercial.surname,
      email: dto.commercial.email
    }
  }
}

export const buildPlaceInteractions = (dto: PlaceInteractionsDto): PlaceInteractions => {
  return {
    place: {
      id: dto.place.id,
      name: dto.place.name,
      address: dto.place.address
    },
    items: dto.items.map((item) => buildPlaceInteraction(item))
  }
}
