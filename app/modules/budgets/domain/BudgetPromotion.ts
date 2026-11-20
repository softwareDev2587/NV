import type {
  BudgetPromotionDto,
  BudgetPromotionTierDto,
  BudgetSpecialPriceDto
} from '../infra/dto'

export type BudgetPromotionTier = {
  measure: 'boxes' | 'units'
  from: number
  to: number | null
  discountAmount: number
  discountPercent: number
  price: number
}

export type BudgetPromotion = {
  id: string
  code: string
  description: string
  validFrom: string
  validTo: string
  tiers: BudgetPromotionTier[]
}

export type BudgetSpecialPrice = {
  // null: descuento sobre la tarifa (prices.rate) en lugar de un precio pactado
  price: number | null
  discountPercent: number
  discountAmount: number
  // Precio propuesto y mínimo de la línea
  finalPrice: number
}

export const buildBudgetPromotionTier = (dto: BudgetPromotionTierDto): BudgetPromotionTier => ({
  measure: dto.measure,
  from: dto.from,
  to: dto.to,
  discountAmount: dto.discountAmount,
  discountPercent: dto.discountPercent,
  price: dto.price
})

export const buildBudgetPromotion = (dto: BudgetPromotionDto): BudgetPromotion => ({
  id: dto.id,
  code: dto.code,
  description: dto.description,
  validFrom: dto.validFrom,
  validTo: dto.validTo,
  tiers: dto.tiers.map(buildBudgetPromotionTier)
})

export const buildBudgetSpecialPrice = (dto: BudgetSpecialPriceDto): BudgetSpecialPrice => ({
  price: dto.price,
  discountPercent: dto.discountPercent,
  discountAmount: dto.discountAmount,
  finalPrice: dto.finalPrice
})
