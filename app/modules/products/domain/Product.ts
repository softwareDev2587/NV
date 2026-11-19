import type { ProductDto } from '../infra/dto'
import { buildProductFamily, type ProductFamily } from './ProductFamily'

export type Product = {
  id: string
  reference: string
  description: string | null
  shortDescription: string | null
  format: string | null
  formatTPV: string | null
  idSupplier: number | null
  idIva: number | null
  vatRate: number | null
  stCant: number | null
  stCantKg: number | null
  family: ProductFamily | null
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
    vatRate: dto.vatRate,
    stCant: dto.stCant,
    stCantKg: dto.stCantKg,
    family: dto.family ? buildProductFamily(dto.family) : null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt
  }
}
