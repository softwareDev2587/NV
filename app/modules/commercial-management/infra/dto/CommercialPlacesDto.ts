export type CommercialPlaceDto = {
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
  } | null
  lastInteraction: {
    type: string
    comment: string
    createdAt: string
  } | null
  lastInteractionAt: string | null
}

export type CommercialPlacesDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  counters: {
    uncontacted: number
    visited: number
    inNegotiation: number
    closed: number
  }
  items: CommercialPlaceDto[]
}

export type PlaceStatusesDto = {
  items: string[]
}

export type CreateInteractionDto = {
  id: string
  type: string
  comment: string
}

export type PlaceInteractionDto = {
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

export type PlaceInteractionsDto = {
  place: {
    id: string
    name: string
    address: string
  }
  items: PlaceInteractionDto[]
}

export type UpdatePlaceStatusDto = {
  commercialStatus: string
}
