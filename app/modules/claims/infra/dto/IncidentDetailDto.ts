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
    name: string
    companyName: string
    reference: string
    email: string
    phoneNumber: string
  }
}
