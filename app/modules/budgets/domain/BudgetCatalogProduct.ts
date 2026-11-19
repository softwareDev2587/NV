import type { BudgetCatalogProductDto } from '../infra/dto'

export type BudgetSaleMode = 'K' | 'C' | 'U'
export type BudgetPriceUnit = 'kg' | 'unit'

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
  priceUnit: BudgetPriceUnit
  saleModes: BudgetSaleMode[]
  defaultSaleMode: BudgetSaleMode
  unitsPerBox: number | null
  kgPerUnit: number | null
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
    priceUnit: dto.priceUnit,
    saleModes: [...dto.saleModes],
    defaultSaleMode: dto.defaultSaleMode,
    unitsPerBox: dto.unitsPerBox,
    kgPerUnit: dto.kgPerUnit,
    prices: {
      rate: dto.prices.rate,
      max: dto.prices.max,
      min: dto.prices.min,
      mode: dto.prices.mode
    }
  }
}
