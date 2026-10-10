import type { IncidentDto } from '../infra/dto/IncidentDto'
import type { IncidentStatus } from './IncidentStatus'

// Fila del listado de incidencias
export type Incident = {
  id: string
  incidentNumber: string
  clientName: string
  clientPhoneNumber: string
  createdAt: string
  status: IncidentStatus
}

export const buildIncident = (dto: IncidentDto): Incident => {
  return {
    id: dto.id,
    incidentNumber: dto.incidentNumber,
    clientName: dto.clientName,
    clientPhoneNumber: dto.clientPhoneNumber,
    createdAt: dto.createdAt,
    status: dto.status
  }
}
