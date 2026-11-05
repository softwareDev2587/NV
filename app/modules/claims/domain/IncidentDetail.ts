import type { IncidentDetailDto } from '../infra/dto/IncidentDetailDto'
import { buildIncidentComment, type IncidentComment } from './IncidentComment'
import { buildIncidentPhoto, type IncidentPhoto } from './IncidentPhoto'
import type { IncidentStatus } from './IncidentStatus'

// Detalle de una incidencia (consumido por la vista /incidents/[id])
export type IncidentDetail = {
  id: string
  incidentNumber: string
  deliveryNoteSeries: string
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
  comments: IncidentComment[]
  client: {
    idClient: number
    name: string | null
    businessName: string | null
    cif: string | null
    emails: string[]
    phone: string | null
  }
}

const splitEmails = (email: string | null): string[] =>
  (email ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)

export const buildIncidentDetail = (dto: IncidentDetailDto): IncidentDetail => {
  return {
    id: dto.id,
    incidentNumber: dto.incidentNumber,
    deliveryNoteSeries: dto.deliveryNoteSeries,
    deliveryNoteNumber: dto.deliveryNoteNumber,
    createdAt: dto.createdAt,
    status: dto.status,
    product: {
      name: dto.product.name.trim(),
      reference: dto.product.reference.trim(),
      affectedUnits: dto.product.affectedUnits
    },
    incidentReason: dto.incidentReason,
    description: dto.description,
    photos: dto.photos.map((photo) => buildIncidentPhoto(photo)),
    comments: dto.comments.map((comment) => buildIncidentComment(comment)),
    client: {
      idClient: dto.client.idClient,
      name: dto.client.name,
      businessName: dto.client.businessName,
      cif: dto.client.cif,
      emails: splitEmails(dto.client.email),
      phone: dto.client.phone
    }
  }
}
