import type {
  BudgetCatalogPrices,
  BudgetCatalogProduct,
  BudgetPriceUnit,
  BudgetSaleMode
} from './BudgetCatalogProduct'
import { toCents } from '~/modules/shared/utils/currency'

// Valores admitidos al editar una línea o el descuento general
export const MIN_LINE_QUANTITY = 1
export const MAX_LINE_QUANTITY = 100_000

export const isValidQuantity = (value: number) =>
  Number.isInteger(value) && value >= MIN_LINE_QUANTITY && value <= MAX_LINE_QUANTITY
export const isValidAmount = (value: number) => Number.isFinite(value) && value >= 0
export const isValidPercent = (value: number) => isValidAmount(value) && value <= 100

// 'rate' pinta el tag «T» (precio de tarifa); 'free' pinta «Libre».
export type BudgetPriceSource = 'rate' | 'free'

export type BudgetLine = {
  productId: string
  reference: string
  description: string
  vatRate: number
  prices: BudgetCatalogPrices
  saleMode: BudgetSaleMode
  saleModes: BudgetSaleMode[]
  priceUnit: BudgetPriceUnit
  unitsPerBox: number | null
  kgPerUnit: number | null
  quantity: number
  price: number
  priceSource: BudgetPriceSource
  erpDiscountPercent: number
  // Dto ERP que trae el producto: solo esta parte queda exenta del precio mínimo.
  defaultErpDiscountPercent: number
  discountPercent: number
  discountAmount: number
}

export type BudgetLineEditableField =
  'quantity' | 'price' | 'erpDiscountPercent' | 'discountPercent' | 'discountAmount'

export type BudgetLinePatch = Partial<Pick<BudgetLine, BudgetLineEditableField>> & {
  saleMode?: BudgetSaleMode
}

export const resolvePriceSource = (price: number, rate: number): BudgetPriceSource => {
  return toCents(price) === toCents(rate) ? 'rate' : 'free'
}

export const buildBudgetLine = (product: BudgetCatalogProduct): BudgetLine => {
  return {
    productId: product.id,
    reference: product.reference,
    description: product.description,
    vatRate: product.vatRate,
    prices: { ...product.prices },
    saleMode: product.defaultSaleMode,
    saleModes: [...product.saleModes],
    priceUnit: product.priceUnit,
    unitsPerBox: product.unitsPerBox,
    kgPerUnit: product.kgPerUnit,
    quantity: 1,
    price: product.prices.rate,
    priceSource: 'rate',
    erpDiscountPercent: product.erpDiscount,
    defaultErpDiscountPercent: product.erpDiscount,
    discountPercent: 0,
    discountAmount: 0
  }
}
