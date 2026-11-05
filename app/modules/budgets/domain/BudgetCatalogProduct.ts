import type { BudgetCatalogProductDto } from '../infra/dto'

export type BudgetCatalogPrices = {
  rate: number
  max: number
  min: number
  mode: number
}

export type BudgetCatalogProduct = {
  id: string
  reference: string
  description: string
  format: string
  packaging: string
  categoryId: string
  isPromotion: boolean
  erpDiscount: number
  prices: BudgetCatalogPrices
}

export const buildBudgetCatalogProduct = (dto: BudgetCatalogProductDto): BudgetCatalogProduct => {
  return {
    id: dto.id,
    reference: dto.reference,
    description: dto.description,
    format: dto.format ?? '',
    packaging: dto.packaging ?? '',
    categoryId: dto.categoryId,
    isPromotion: dto.isPromotion,
    erpDiscount: dto.erpDiscount,
    prices: {
      rate: dto.prices.rate,
      max: dto.prices.max,
      min: dto.prices.min,
      mode: dto.prices.mode
    }
  }
}
