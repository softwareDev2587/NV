export type IncidentStatusDto = 'pending' | 'in_progress' | 'rejected' | 'closed'

export type IncidentClientDto = {
  idClient: number
  name: string // nombre comercial
  businessName: string // razón social
  cif: string
  phone: string | null
}

export type IncidentDto = {
  id: string
  incidentNumber: string
  createdAt: string
  status: IncidentStatusDto
  client: IncidentClientDto
}

export type IncidentsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: IncidentDto[]
}
