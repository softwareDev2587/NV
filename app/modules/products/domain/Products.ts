import type { ProductsDto } from '../infra/dto'
import { buildProduct, type Product } from './Product'

export type Products = {
  products: Product[]
  pagination: {
    total: number
    page: number
    limit: number
  }
}

export const buildProducts = (dto: ProductsDto): Products => {
  return {
    products: dto.items.map(buildProduct),
    pagination: {
      total: dto.pagination.total,
      page: dto.pagination.page,
      limit: dto.pagination.limit
    }
  }
}
