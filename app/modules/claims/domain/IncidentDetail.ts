import type { IncidentDetailDto } from '../infra/dto/IncidentDetailDto'
import { buildIncidentPhoto, type IncidentPhoto } from './IncidentPhoto'
import type { IncidentStatus } from './IncidentStatus'

// Detalle de una incidencia (consumido por la vista /incidents/[id])
export type IncidentDetail = {
  id: string
  incidentNumber: string
  deliveryNoteNumber: string
  createdAt: string
  status: IncidentStatus
  product: {
    name: string
    reference: string
    affectedUnits: number
  }
  incidentReason: string
  description: string
  photos: IncidentPhoto[]
  client: {
    name: string
    companyName: string
    reference: string
    email: string
    phoneNumber: string
  }
}

export const buildIncidentDetail = (dto: IncidentDetailDto): IncidentDetail => {
  return {
    id: dto.id,
    incidentNumber: dto.incidentNumber,
    deliveryNoteNumber: dto.deliveryNoteNumber,
    createdAt: dto.createdAt,
    status: dto.status,
    product: {
      name: dto.product.name,
      reference: dto.product.reference,
      affectedUnits: dto.product.affectedUnits
    },
    incidentReason: dto.incidentReason,
    description: dto.description,
    photos: dto.photos.map((photo) => buildIncidentPhoto(photo)),
    client: {
      name: dto.client.name,
      companyName: dto.client.companyName,
      reference: dto.client.reference,
      email: dto.client.email,
      phoneNumber: dto.client.phoneNumber
    }
  }
}
