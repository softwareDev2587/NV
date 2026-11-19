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

// Datos de una línea que intervienen en el cálculo: precio, descuentos y cantidad facturable.
export type BudgetLineAmounts = Pick<
  BudgetLine,
  | 'saleMode'
  | 'quantity'
  | 'unitsPerBox'
  | 'kgPerUnit'
  | 'price'
  | 'erpDiscountPercent'
  | 'defaultErpDiscountPercent'
  | 'discountPercent'
  | 'discountAmount'
>

export type BudgetLineQuantities = {
  boxes: number
  units: number
  kilos: number
}

// Réplica del cálculo del servidor: dinero en céntimos enteros y porcentajes en centésimas de
// punto (21 % → 2100), con bigint y redondeo a céntimos, mitad hacia arriba, en cada paso.
const PERCENT_SCALE = 10000n
const BILLED_SCALE = 1000n

const toMinorUnits = (value: number): bigint => BigInt(Math.round(value * 100))
const fromMinorUnits = (value: bigint): number => Number(value) / 100

// División entera de valores no negativos redondeando la mitad hacia arriba.
const divideRounded = (numerator: bigint, denominator: bigint): bigint =>
  (2n * numerator + denominator) / (2n * denominator)

const applyPercent = (cents: bigint, percent: bigint): bigint =>
  divideRounded(cents * percent, PERCENT_SCALE)

// Cantidad facturada en milésimas: kilos en K, unidades en C y U. Los kilos de una línea K son
// piezas × kgPerUnit; en C, las cajas se convierten antes a unidades.
export const calculateBilledThousandths = (
  line: Pick<BudgetLine, 'saleMode' | 'quantity' | 'unitsPerBox' | 'kgPerUnit'>
): bigint => {
  const units = line.saleMode === 'C' ? line.quantity * (line.unitsPerBox ?? 0) : line.quantity
  const unitsT = BigInt(Math.round(units * 1000))
  if (line.saleMode === 'K') return BigInt(Math.round(Number(unitsT) * (line.kgPerUnit ?? 0)))
  return unitsT
}

// Cajas, unidades y kilos que se muestran en el formulario. Las cajas se redondean a 2 decimales;
// las unidades y los kilos, a 3 (gramos), mitad hacia arriba.
export const calculateLineQuantities = (
  line: Pick<BudgetLine, 'saleMode' | 'quantity' | 'unitsPerBox' | 'kgPerUnit'>
): BudgetLineQuantities => {
  const units = line.saleMode === 'C' ? line.quantity * (line.unitsPerBox ?? 0) : line.quantity
  const unitsT = BigInt(Math.round(units * 1000))
  const kilosT = BigInt(Math.round(Number(unitsT) * (line.kgPerUnit ?? 0)))
  const unitsPerBoxT = line.unitsPerBox ? BigInt(Math.round(line.unitsPerBox * 1000)) : 0n
  const boxesCents =
    line.saleMode === 'K' || unitsPerBoxT === 0n ? 0n : divideRounded(unitsT * 100n, unitsPerBoxT)

  return {
    boxes: fromMinorUnits(boxesCents),
    units: Number(unitsT) / 1000,
    kilos: Number(kilosT) / 1000
  }
}

// precio × cantidadFacturada × (1 − ERP%) × (1 − Dto%) − Dto€, nunca negativo.
const calculateLineSubtotalCents = (line: BudgetLineAmounts): bigint => {
  const billed = calculateBilledThousandths(line)
  const gross =
    toMinorUnits(line.price) *
    billed *
    (PERCENT_SCALE - toMinorUnits(line.erpDiscountPercent)) *
    (PERCENT_SCALE - toMinorUnits(line.discountPercent))
  const scale = PERCENT_SCALE * PERCENT_SCALE * BILLED_SCALE
  const subtotal = gross - toMinorUnits(line.discountAmount) * scale

  return subtotal > 0n ? divideRounded(subtotal, scale) : 0n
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
    const billed = calculateBilledThousandths(line)
    // Sin cantidad facturable no hay forma de comparar con el mínimo: la línea queda en error.
    const netUnitPrice = billed === 0n ? 0n : divideRounded(taxableBase * BILLED_SCALE, billed)
    // Solo el Dto ERP por defecto del catálogo puede bajar del precio mínimo: rebaja el suelo de
    // comparación. El resto de descuentos (Dto %, Dto € y general) se miden contra ese suelo.
    const exemptPercent = Math.min(line.erpDiscountPercent, line.defaultErpDiscountPercent)
    const minimumCents = toMinorUnits(line.prices.min)
    const exemptScaled = toMinorUnits(exemptPercent)

    if (
      billed === 0n ||
      netUnitPrice * PERCENT_SCALE < minimumCents * (PERCENT_SCALE - exemptScaled)
    ) {
      belowMinimumIds.add(line.productId)
    }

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
