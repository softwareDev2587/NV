import type { ClientsDto } from '../infra/dto/ClientsDto'
import { buildClient, type Client } from './Client'

export type Clients = {
  clients: Client[]
  pagination: {
    total: number
    page: number
    limit: number
  }
}

export const buildClients = (dto: ClientsDto): Clients => {
  return {
    clients: dto.items.map((item) => buildClient(item)),
    pagination: {
      total: dto.pagination.total,
      page: dto.pagination.page,
      limit: dto.pagination.limit
    }
  }
}
