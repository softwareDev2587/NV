import type { BudgetCatalogPrices, BudgetCatalogProduct } from './BudgetCatalogProduct'
import { toCents } from '~/modules/shared/utils/currency'

// 'rate' pinta el tag «T» (precio de tarifa); 'free' pinta «Libre».
export type BudgetPriceSource = 'rate' | 'free'

export type BudgetLine = {
  productId: string
  description: string
  packaging: string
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
    packaging: product.packaging,
    prices: { ...product.prices },
    quantity: 1,
    price: product.prices.rate,
    priceSource: 'rate',
    erpDiscountPercent: product.erpDiscount,
    discountPercent: 0,
    discountAmount: 0
  }
}
