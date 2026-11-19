import type { ProductFamilyDto } from './ProductFamilyDto'

export type ProductDto = {
  id: string
  reference: string
  description: string | null
  shortDescription: string | null
  format: string | null
  formatTPV: string | null
  idProv: number | null
  idIva: number | null
  vatRate: number | null
  stCant: number | null
  stCantKg: number | null
  // null = «Sin categoría»
  family: ProductFamilyDto | null
  createdAt: string
  updatedAt: string
}

export type ProductsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: ProductDto[]
}
