import type { BudgetCatalogPrices, BudgetCatalogProduct } from './BudgetCatalogProduct'
import { toCents } from '~/modules/shared/utils/currency'

// Valores admitidos al editar una línea o el descuento general
export const isValidQuantity = (value: number) => Number.isInteger(value) && value >= 1
export const isValidAmount = (value: number) => Number.isFinite(value) && value >= 0
export const isValidPercent = (value: number) => isValidAmount(value) && value <= 100

// 'rate' pinta el tag «T» (precio de tarifa); 'free' pinta «Libre».
export type BudgetPriceSource = 'rate' | 'free'

export type BudgetLine = {
  productId: string
  description: string
  vatRate: number
  prices: BudgetCatalogPrices
  quantity: number
  price: number
  priceSource: BudgetPriceSource
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
}

export type BudgetLineEditableField =
  'quantity' | 'price' | 'erpDiscountPercent' | 'discountPercent' | 'discountAmount'

export type BudgetLinePatch = Partial<Pick<BudgetLine, BudgetLineEditableField>>

export const resolvePriceSource = (price: number, rate: number): BudgetPriceSource => {
  return toCents(price) === toCents(rate) ? 'rate' : 'free'
}

export const buildBudgetLine = (product: BudgetCatalogProduct): BudgetLine => {
  return {
    productId: product.id,
    description: product.description,
    vatRate: product.vatRate,
    prices: { ...product.prices },
    quantity: 1,
    price: product.prices.rate,
    priceSource: 'rate',
    erpDiscountPercent: product.erpDiscount,
    discountPercent: 0,
    discountAmount: 0
  }
}
