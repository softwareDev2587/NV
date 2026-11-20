import type { BudgetCatalogPrices, BudgetSaleMode } from './BudgetCatalogProduct'
import type { BudgetPromotion, BudgetPromotionTier, BudgetSpecialPrice } from './BudgetPromotion'

// Datos de una línea de los que depende su precio de referencia y su mínimo.
export type BudgetLinePricing = {
  saleMode: BudgetSaleMode
  quantity: number
  unitsPerBox: number | null
  prices: BudgetCatalogPrices
  specialPrice: BudgetSpecialPrice | null
  defaultPromotionId: string | null
  promotions: BudgetPromotion[]
  promotionId: string | null
}

export type BudgetLineReference = {
  source: 'rate' | 'promotion' | 'special'
  // Precio propuesto para la línea
  price: number
  // Suelo del precio de la línea
  minPrice: number
  // Promoción aplicada, si la línea alcanza algún tramo
  promotion: BudgetPromotion | null
}

const toThousandths = (value: number): bigint => BigInt(Math.round(value * 1000))

// Unidades de la línea en milésimas: en C, las cajas se convierten antes a unidades.
export const calculateLineUnitsThousandths = (
  line: Pick<BudgetLinePricing, 'saleMode' | 'quantity' | 'unitsPerBox'>
): bigint => {
  const units = line.saleMode === 'C' ? line.quantity * (line.unitsPerBox ?? 0) : line.quantity
  return toThousandths(units)
}

// Las cajas se cuentan en cualquier modo (6 uds en modo U = 1 caja); las unidades, tal cual.
// Se compara en enteros: unidades ÷ unitsPerBox ≥ from ⇔ unidades × 1000 ≥ from × unitsPerBox.
const isTierReached = (tier: BudgetPromotionTier, line: BudgetLinePricing): boolean => {
  const unitsT = calculateLineUnitsThousandths(line)
  const fromT = toThousandths(tier.from)
  const toT = tier.to === null ? null : toThousandths(tier.to)

  if (tier.measure === 'units') return unitsT >= fromT && (toT === null || unitsT <= toT)

  const unitsPerBoxT = line.unitsPerBox ? toThousandths(line.unitsPerBox) : 0n
  if (unitsPerBoxT === 0n) return false
  return (
    unitsT * 1000n >= fromT * unitsPerBoxT && (toT === null || unitsT * 1000n <= toT * unitsPerBoxT)
  )
}

// Entre varios tramos alcanzados se aplica el de menor precio.
const findReachedTier = (
  promotion: BudgetPromotion,
  line: BudgetLinePricing
): BudgetPromotionTier | null =>
  promotion.tiers
    .filter((tier) => isTierReached(tier, line))
    .reduce<BudgetPromotionTier | null>(
      (best, tier) => (best === null || tier.price < best.price ? tier : best),
      null
    )

// El comercial solo elige promoción sin precio especial ni predeterminada y con alguna vigente.
export const canChoosePromotion = (
  line: Pick<BudgetLinePricing, 'specialPrice' | 'defaultPromotionId' | 'promotions'>
): boolean =>
  line.specialPrice === null && line.defaultPromotionId === null && line.promotions.length > 0

export const resolveLineReference = (line: BudgetLinePricing): BudgetLineReference => {
  // finalPrice ya viene calculado, también cuando es un descuento sobre la tarifa (price: null).
  if (line.specialPrice !== null) {
    return {
      source: 'special',
      price: line.specialPrice.finalPrice,
      minPrice: line.specialPrice.finalPrice,
      promotion: null
    }
  }

  const promotionId = line.defaultPromotionId ?? line.promotionId
  const promotion = promotionId
    ? (line.promotions.find((candidate) => candidate.id === promotionId) ?? null)
    : null
  const tier = promotion ? findReachedTier(promotion, line) : null

  // Con promoción aplicada el suelo es su precio, aunque quede por debajo de prices.min.
  if (promotion && tier) {
    return { source: 'promotion', price: tier.price, minPrice: tier.price, promotion }
  }
  return { source: 'rate', price: line.prices.rate, minPrice: line.prices.min, promotion: null }
}
