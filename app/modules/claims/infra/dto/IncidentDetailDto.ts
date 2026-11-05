import type { IncidentStatusDto } from './IncidentDto'

export type IncidentPhotoDto = {
  id: string
  url: string
  filename: string
  sizeBytes: number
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
  client: {
    idClient: number
    name: string | null // nombre comercial
    businessName: string | null // razón social
    cif: string | null
    email: string | null // puede contener varias direcciones separadas por ';'
    phone: string | null
  }
}
