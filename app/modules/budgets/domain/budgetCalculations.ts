import type { BudgetLine } from './BudgetLine'

export type BudgetGeneralDiscount = {
  percent: number
  amount: number
}

export type BudgetVatBreakdownRow = {
  vatRate: number
  taxableBase: number
  vat: number
  total: number
}

export type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number
  taxableBase: number
  vat: number
  total: number
  vatBreakdown: BudgetVatBreakdownRow[]
  belowMinimumIds: Set<string>
}

export type BudgetLineAmounts = Pick<
  BudgetLine,
  'price' | 'quantity' | 'erpDiscountPercent' | 'discountPercent' | 'discountAmount'
>

// Réplica del cálculo del servidor: dinero en céntimos enteros y porcentajes en centésimas de
// punto (21 % → 2100), con bigint y redondeo a céntimos, mitad hacia arriba, en cada paso.
const PERCENT_SCALE = 10000n

const toMinorUnits = (value: number): bigint => BigInt(Math.round(value * 100))
const fromMinorUnits = (value: bigint): number => Number(value) / 100

// División entera de valores no negativos redondeando la mitad hacia arriba.
const divideRounded = (numerator: bigint, denominator: bigint): bigint =>
  (2n * numerator + denominator) / (2n * denominator)

const applyPercent = (cents: bigint, percent: bigint): bigint =>
  divideRounded(cents * percent, PERCENT_SCALE)

// precio × cantidad × (1 − ERP%) × (1 − Dto%) − Dto€, nunca negativo.
const calculateLineSubtotalCents = (line: BudgetLineAmounts): bigint => {
  const gross = toMinorUnits(line.price) * BigInt(line.quantity)
  // Los dos descuentos porcentuales se aplican juntos y se redondea una sola vez.
  const afterDiscount = divideRounded(
    gross *
      (PERCENT_SCALE - toMinorUnits(line.erpDiscountPercent)) *
      (PERCENT_SCALE - toMinorUnits(line.discountPercent)),
    PERCENT_SCALE * PERCENT_SCALE
  )
  const subtotal = afterDiscount - toMinorUnits(line.discountAmount)

  return subtotal > 0n ? subtotal : 0n
}

export const calculateLineSubtotal = (line: BudgetLineAmounts): number =>
  fromMinorUnits(calculateLineSubtotalCents(line))

// Reparte `amount` entre las líneas en proporción a su subtotal; los céntimos que sobran van
// a las líneas con mayor resto (a igualdad, a la primera).
const allocateByLargestRemainder = (amount: bigint, subtotals: bigint[]): bigint[] => {
  const total = subtotals.reduce((sum, subtotal) => sum + subtotal, 0n)
  if (total === 0n || amount === 0n) return subtotals.map(() => 0n)

  const parts = subtotals.map((subtotal, index) => ({
    index,
    share: (amount * subtotal) / total,
    remainder: (amount * subtotal) % total
  }))
  const leftover = Number(amount - parts.reduce((sum, part) => sum + part.share, 0n))

  const byRemainder = [...parts].sort((a, b) =>
    a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1
  )
  byRemainder.slice(0, leftover).forEach((part) => (part.share += 1n))

  return parts.map((part) => part.share)
}

export const calculateBudgetSummary = (
  lines: BudgetLine[],
  generalDiscount: BudgetGeneralDiscount
): BudgetSummary => {
  const subtotals = lines.map(calculateLineSubtotalCents)
  const linesSubtotal = subtotals.reduce((sum, subtotal) => sum + subtotal, 0n)

  // RN-14: el descuento general (% + €) nunca supera el subtotal de las líneas.
  const requested =
    applyPercent(linesSubtotal, toMinorUnits(generalDiscount.percent)) +
    toMinorUnits(generalDiscount.amount)
  const discount = requested < linesSubtotal ? requested : linesSubtotal
  const shares = allocateByLargestRemainder(discount, subtotals)

  const belowMinimumIds = new Set<string>()
  const breakdown = new Map<bigint, { taxableBase: bigint; vat: bigint }>()
  let vat = 0n

  lines.forEach((line, index) => {
    const taxableBase = subtotals[index]! - shares[index]!
    const lineVat = applyPercent(taxableBase, toMinorUnits(line.vatRate))
    const netUnitPrice = divideRounded(taxableBase, BigInt(line.quantity))

    if (netUnitPrice < toMinorUnits(line.prices.min)) belowMinimumIds.add(line.productId)

    const row = breakdown.get(toMinorUnits(line.vatRate)) ?? { taxableBase: 0n, vat: 0n }
    breakdown.set(toMinorUnits(line.vatRate), {
      taxableBase: row.taxableBase + taxableBase,
      vat: row.vat + lineVat
    })
    vat += lineVat
  })

  const taxableBase = linesSubtotal - discount

  return {
    linesSubtotal: fromMinorUnits(linesSubtotal),
    generalDiscount: fromMinorUnits(discount),
    taxableBase: fromMinorUnits(taxableBase),
    vat: fromMinorUnits(vat),
    total: fromMinorUnits(taxableBase + vat),
    vatBreakdown: [...breakdown.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([rate, row]) => ({
        vatRate: Number(rate) / 100,
        taxableBase: fromMinorUnits(row.taxableBase),
        vat: fromMinorUnits(row.vat),
        total: fromMinorUnits(row.taxableBase + row.vat)
      })),
    belowMinimumIds
  }
}
