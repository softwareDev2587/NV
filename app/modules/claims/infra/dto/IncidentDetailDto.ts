import type { IncidentStatusDto } from './IncidentDto'

export type IncidentPhotoDto = {
  id: string
  url: string
  filename: string
  sizeBytes: number
}

export type IncidentCommentDto = {
  id: string
  text: string
  createdAt: string
  updatedAt: string | null // null si nunca se editó
  author: {
    id: string
    name: string
  }
}

export type IncidentDetailDto = {
  id: string
  incidentNumber: string
  deliveryNoteSeries: string
  deliveryNoteNumber: string
  createdAt: string
  status: IncidentStatusDto
  product: {
    name: string
    reference: string
    affectedUnits: number
  }
  incidentReason: string
  description: string
  photos: IncidentPhotoDto[]
  comments: IncidentCommentDto[] // más recientes primero
  client: {
    idClient: number
    name: string | null // nombre comercial
    businessName: string | null // razón social
    cif: string | null
    email: string | null // puede contener varias direcciones separadas por ';'
    phone: string | null
  }
}
