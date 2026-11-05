import type { IncidentStatusDto } from '../dto'

export type IncidentsQuery = {
  page?: number
  limit?: number
  client?: string // búsqueda única: idClient, nombre comercial, razón social o CIF
  status?: IncidentStatusDto
}
