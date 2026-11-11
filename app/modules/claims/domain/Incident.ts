import type { IncidentClientDto, IncidentDto, IncidentsDto } from '../infra/dto/IncidentDto'
import type { IncidentStatus } from './IncidentStatus'

// Fila del listado de incidencias
export type Incident = {
  id: string
  incidentNumber: string
  createdAt: string
  status: IncidentStatus
  client: IncidentClientDto
}

export const buildIncident = (dto: IncidentDto): Incident => {
  return {
    id: dto.id,
    incidentNumber: dto.incidentNumber,
    createdAt: dto.createdAt,
    status: dto.status,
    client: { ...dto.client }
  }
}

export type Incidents = {
  incidents: Incident[]
  pagination: { total: number; page: number; limit: number }
}

export const buildIncidents = (dto: IncidentsDto): Incidents => ({
  incidents: dto.items.map((incident) => buildIncident(incident)),
  pagination: { ...dto.pagination }
})
