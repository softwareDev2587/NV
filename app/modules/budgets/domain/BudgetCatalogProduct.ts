import type { BudgetCatalogProductDto } from '../infra/dto'
import {
  buildBudgetPromotion,
  buildBudgetSpecialPrice,
  type BudgetPromotion,
  type BudgetSpecialPrice
} from './BudgetPromotion'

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
  isNew: boolean
  isPromotion: boolean
  priceUnit: BudgetPriceUnit
  saleModes: BudgetSaleMode[]
  defaultSaleMode: BudgetSaleMode
  unitsPerBox: number | null
  kgPerUnit: number | null
  prices: BudgetCatalogPrices
  specialPrice: BudgetSpecialPrice | null
  defaultPromotionId: string | null
  promotions: BudgetPromotion[]
}

export const buildBudgetCatalogProduct = (dto: BudgetCatalogProductDto): BudgetCatalogProduct => {
  return {
    id: dto.id,
    reference: dto.reference,
    description: dto.description,
    format: dto.format ?? '',
    categoryId: dto.categoryId,
    vatRate: dto.vatRate,
    isNew: dto.isNew,
    isPromotion: dto.isPromotion,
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
    },
    specialPrice: dto.specialPrice ? buildBudgetSpecialPrice(dto.specialPrice) : null,
    defaultPromotionId: dto.defaultPromotionId,
    promotions: dto.promotions.map(buildBudgetPromotion)
  }
}
