import { exceedsStock, type BudgetLine } from './BudgetLine'
import { toCents } from '~/modules/shared/utils/currency'

export const BUDGET_VAT_RATE = 0.21

export type BudgetGeneralDiscount = {
  percent: number
  amount: number
}

export type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number
  taxableBase: number
  vat: number
  total: number
  belowMinimumIds: Set<string>
  overStockIds: Set<string>
}

export type BudgetLineAmounts = Pick<
  BudgetLine,
  'price' | 'quantity' | 'erpDiscountPercent' | 'discountPercent' | 'discountAmount'
>

// precio × cantidad × (1 − ERP%) × (1 − Dto%) − Dto€, nunca negativo.
export const calculateLineSubtotal = (line: BudgetLineAmounts): number => {
  const discounted =
    line.price *
    line.quantity *
    (1 - line.erpDiscountPercent / 100) *
    (1 - line.discountPercent / 100)

  return Math.max(0, discounted - line.discountAmount)
}

// Neto unitario tras aplicar la parte del descuento general que corresponde a la línea.
const isBelowMinimum = (line: BudgetLine, subtotal: number, generalDiscountShare: number) => {
  const netUnitPrice = (subtotal - generalDiscountShare) / line.quantity
  return toCents(netUnitPrice) < toCents(line.prices.min)
}

export type BudgetTotals = Pick<
  BudgetSummary,
  'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'vat' | 'total'
>

// RN-14 (descuento general, nunca mayor que el subtotal) y RN-20 (base, IVA y total).
export const calculateBudgetTotals = (
  linesSubtotal: number,
  generalDiscount: BudgetGeneralDiscount
): BudgetTotals => {
  const discount = Math.min(
    linesSubtotal,
    (linesSubtotal * generalDiscount.percent) / 100 + generalDiscount.amount
  )
  const taxableBase = linesSubtotal - discount
  const vat = taxableBase * BUDGET_VAT_RATE

  return {
    linesSubtotal,
    generalDiscount: discount,
    taxableBase,
    vat,
    total: taxableBase + vat
  }
}

export const calculateBudgetSummary = (
  lines: BudgetLine[],
  generalDiscount: BudgetGeneralDiscount
): BudgetSummary => {
  const subtotals = lines.map((line) => ({ line, subtotal: calculateLineSubtotal(line) }))
  const linesSubtotal = subtotals.reduce((sum, { subtotal }) => sum + subtotal, 0)
  const totals = calculateBudgetTotals(linesSubtotal, generalDiscount)

  // El descuento general se reparte en proporción al subtotal de cada línea.
  const belowMinimumIds = new Set(
    subtotals
      .filter(({ line, subtotal }) => {
        const share = linesSubtotal > 0 ? (totals.generalDiscount * subtotal) / linesSubtotal : 0
        return isBelowMinimum(line, subtotal, share)
      })
      .map(({ line }) => line.productId)
  )

  const overStockIds = new Set(lines.filter(exceedsStock).map((line) => line.productId))

  return { ...totals, belowMinimumIds, overStockIds }
}
