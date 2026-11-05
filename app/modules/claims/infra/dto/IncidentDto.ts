export type IncidentStatusDto = 'pending' | 'in_progress' | 'rejected' | 'closed'

export type IncidentClientDto = {
  idClient: number
  name: string | null // nombre comercial
  businessName: string | null // razón social
  cif: string | null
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
