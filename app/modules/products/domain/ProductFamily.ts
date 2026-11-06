import type { ProductFamilyDto } from '../infra/dto'

// Valor especial de `familyId` para filtrar los productos sin categoría.
export const PRODUCT_FAMILY_NONE = 'none'

export type ProductFamily = {
  id: string
  name: string
}

export const buildProductFamily = (dto: ProductFamilyDto): ProductFamily => {
  return {
    id: dto.id,
    name: dto.name
  }
}
