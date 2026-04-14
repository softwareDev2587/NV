import type { ClientDto } from '../infra/dto/ClientsDto'

export type Client = {
  id: string
  idClient: number
  name: string
  businessName: string
  billing: number | null
  cif: string
  phone: string | null
  postalCode: string
  countryName: string
  provinceName: string
  townName: string
  address: string
  type: string | null
}

export const buildClient = (dto: ClientDto): Client => {
  return {
    id: dto.id,
    idClient: dto.idClient,
    name: dto.name,
    businessName: dto.businessName,
    billing: dto.billingVolume12m ?? null,
    cif: dto.cif,
    phone: dto.phone,
    postalCode: dto.postalCode,
    countryName: dto.countryName,
    provinceName: dto.provinceName,
    townName: dto.townName,
    address: dto.address,
    type: dto.type ?? null
  }
}
