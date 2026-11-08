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
  categoryId: string | null
  vatRate: number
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
    categoryId: dto.categoryId,
    vatRate: dto.vatRate,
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
