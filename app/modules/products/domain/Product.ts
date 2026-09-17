import type { ProductDto } from '../infra/dto'

export type Product = {
  id: string
  reference: string
  description: string | null
  shortDescription: string | null
  format: string | null
  formatTPV: string | null
  idProvince: number | null
  idIva: number | null
  createdAt: string
  updatedAt: string
}

export const buildProduct = (dto: ProductDto): Product => {
  return {
    id: dto.id,
    reference: dto.reference,
    description: dto.description,
    shortDescription: dto.shortDescription,
    format: dto.format,
    formatTPV: dto.formatTPV,
    idProvince: dto.idProvince,
    idIva: dto.idIva,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt
  }
}
