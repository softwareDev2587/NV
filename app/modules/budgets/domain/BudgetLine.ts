import type {
  BudgetCatalogPrices,
  BudgetCatalogProduct,
  BudgetPriceUnit,
  BudgetSaleMode
} from './BudgetCatalogProduct'
import type { BudgetPromotion, BudgetSpecialPrice } from './BudgetPromotion'
import { resolveLineReference, type BudgetLineReference } from './budgetPricing'
import { toCents } from '~/modules/shared/utils/currency'

// Valores admitidos al editar una línea o el descuento general
export const MIN_LINE_QUANTITY = 1
export const MAX_LINE_QUANTITY = 100_000

export const isValidQuantity = (value: number) =>
  Number.isInteger(value) && value >= MIN_LINE_QUANTITY && value <= MAX_LINE_QUANTITY
export const isValidAmount = (value: number) => Number.isFinite(value) && value >= 0
export const isValidPercent = (value: number) => isValidAmount(value) && value <= 100

// Origen del precio de la línea: 'rate' pinta «T» (tarifa), 'promotion' «P», 'special' «E» y
// 'free' «Libre» (precio tecleado por el comercial).
export type BudgetPriceSource = 'rate' | 'promotion' | 'special' | 'free'

export type BudgetLine = {
  productId: string
  reference: string
  description: string
  vatRate: number
  prices: BudgetCatalogPrices
  // Precio especial del cliente (manda su finalPrice); con él no hay promociones
  specialPrice: BudgetSpecialPrice | null
  // Promoción fija del cliente: se aplica siempre y no se puede cambiar
  defaultPromotionId: string | null
  promotions: BudgetPromotion[]
  // Promoción elegida por el comercial; null con predeterminada, precio especial o sin promoción
  promotionId: string | null
  saleMode: BudgetSaleMode
  saleModes: BudgetSaleMode[]
  priceUnit: BudgetPriceUnit
  unitsPerBox: number | null
  kgPerUnit: number | null
  quantity: number
  price: number
  priceSource: BudgetPriceSource
  discountPercent: number
  discountAmount: number
}

export type BudgetLineEditableField = 'quantity' | 'price' | 'discountPercent' | 'discountAmount'

export type BudgetLinePatch = Partial<Pick<BudgetLine, BudgetLineEditableField>> & {
  saleMode?: BudgetSaleMode
  promotionId?: string | null
}

// Un precio igual al de referencia conserva su origen automático; cualquier otro es «Libre».
export const resolvePriceSource = (
  price: number,
  reference: Pick<BudgetLineReference, 'price' | 'source'>
): BudgetPriceSource => {
  return toCents(price) === toCents(reference.price) ? reference.source : 'free'
}

export const buildBudgetLine = (product: BudgetCatalogProduct): BudgetLine => {
  const line = {
    productId: product.id,
    reference: product.reference,
    description: product.description,
    vatRate: product.vatRate,
    prices: { ...product.prices },
    specialPrice: product.specialPrice ? { ...product.specialPrice } : null,
    defaultPromotionId: product.defaultPromotionId,
    promotions: product.promotions.map((promotion) => ({ ...promotion })),
    promotionId: null,
    saleMode: product.defaultSaleMode,
    saleModes: [...product.saleModes],
    priceUnit: product.priceUnit,
    unitsPerBox: product.unitsPerBox,
    kgPerUnit: product.kgPerUnit,
    quantity: 1,
    price: product.prices.rate,
    priceSource: 'rate' as BudgetPriceSource,
    discountPercent: 0,
    discountAmount: 0
  }
  // El precio propuesto depende del cliente: precio especial, promoción o tarifa.
  const reference = resolveLineReference(line)
  return { ...line, price: reference.price, priceSource: reference.source }
}
