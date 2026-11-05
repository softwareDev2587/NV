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
    idClient: number
    name: string
    businessName: string
    cif: string
    email: string
    phone: string | null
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
      idClient: dto.client.idClient,
      name: dto.client.name,
      businessName: dto.client.businessName,
      cif: dto.client.cif,
      email: dto.client.email,
      phone: dto.client.phone
    }
  }
}
