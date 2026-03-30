import type { CommercialPlaceDto } from '../infra/dto/CommercialPlacesDto'

export type CommercialPlace = {
  id: string
  name: string
  address: string
  commercialStatus: string
  commercial: {
    id: string
    name: string
    surname: string
    surname2: string | null
    email: string
    fullName: string
  } | null
  lastInteraction: {
    type: string
    comment: string
    createdAt: string
  } | null
  lastInteractionAt: string | null
}

export const buildCommercialPlace = (dto: CommercialPlaceDto): CommercialPlace => {
  return {
    id: dto.id,
    name: dto.name,
    address: dto.address,
    commercialStatus: dto.commercialStatus,
    commercial: dto.commercial
      ? {
          id: dto.commercial.id,
          name: dto.commercial.name,
          surname: dto.commercial.surname,
          surname2: dto.commercial.surname2,
          email: dto.commercial.email,
          fullName: `${dto.commercial.name} ${dto.commercial.surname}${dto.commercial.surname2 ? ` ${dto.commercial.surname2}` : ''}`
        }
      : null,
    lastInteraction: dto.lastInteraction
      ? {
          type: dto.lastInteraction.type,
          comment: dto.lastInteraction.comment,
          createdAt: dto.lastInteraction.createdAt
        }
      : null,
    lastInteractionAt: dto.lastInteractionAt
  }
}
