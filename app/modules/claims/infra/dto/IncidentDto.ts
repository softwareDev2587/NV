export type IncidentStatusDto = 'pending' | 'in_progress' | 'rejected' | 'closed'

export type IncidentDto = {
  id: string
  incidentNumber: string
  clientName: string
  clientPhoneNumber: string
  createdAt: string
  status: IncidentStatusDto
}

export type IncidentsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: IncidentDto[]
}
