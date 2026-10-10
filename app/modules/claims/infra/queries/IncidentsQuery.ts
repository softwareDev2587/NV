import type { IncidentStatusDto } from '../dto'

export type IncidentsQuery = {
  page?: number
  limit?: number
  client?: string
  phoneNumber?: string
  dateFrom?: string // YYYY-MM-DD
  dateTo?: string // YYYY-MM-DD
  status?: IncidentStatusDto
}
