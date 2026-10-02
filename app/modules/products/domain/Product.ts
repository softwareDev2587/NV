import type { ProductDto } from '../infra/dto'

export type Product = {
  id: string
  reference: string
  description: string | null
  shortDescription: string | null
  format: string | null
  formatTPV: string | null
  idSupplier: number | null
  idIva: number | null
  stCant: number | null
  stCantKg: number | null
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
    idSupplier: dto.idProv,
    idIva: dto.idIva,
    stCant: dto.stCant,
    stCantKg: dto.stCantKg,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt
  }
}
