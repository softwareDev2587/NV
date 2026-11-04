import {
  buildBudgetLine,
  calculateBudgetSummary,
  resolvePriceSource,
  type BudgetCatalogProduct,
  type BudgetGeneralDiscount,
  type BudgetLine,
  type BudgetLineEditableField,
  type BudgetLinePatch
} from '../../domain'

const isValidQuantity = (value: number) => Number.isInteger(value) && value >= 1
const isValidAmount = (value: number) => Number.isFinite(value) && value >= 0
const isValidPercent = (value: number) => isValidAmount(value) && value <= 100

const LINE_VALIDATORS: Record<BudgetLineEditableField, (value: number) => boolean> = {
  quantity: isValidQuantity,
  price: isValidAmount,
  erpDiscountPercent: isValidPercent,
  discountPercent: isValidPercent,
  discountAmount: isValidAmount
}

const GENERAL_DISCOUNT_VALIDATORS: Record<keyof BudgetGeneralDiscount, (value: number) => boolean> =
  {
    percent: isValidPercent,
    amount: isValidAmount
  }

// Descarta los valores inválidos: el campo conserva su último valor válido.
const pickValid = <T extends string>(
  patch: Partial<Record<T, number>>,
  validators: Record<T, (value: number) => boolean>
): Partial<Record<T, number>> => {
  return Object.fromEntries(
    Object.entries(patch).filter(([field, value]) => validators[field as T](value as number))
  ) as Partial<Record<T, number>>
}

export const useBudgetLines = () => {
  const lines = ref<BudgetLine[]>([])
  const generalDiscount = ref<BudgetGeneralDiscount>({ percent: 0, amount: 0 })

  const summary = computed(() => calculateBudgetSummary(lines.value, generalDiscount.value))
  const addedProductIds = computed(() => new Set(lines.value.map((line) => line.productId)))
  const belowMinimumCount = computed(() => summary.value.belowMinimumIds.size)
  const overStockCount = computed(() => summary.value.overStockIds.size)
  const hasErrors = computed(() => belowMinimumCount.value + overStockCount.value > 0)

  const findLine = (productId: string) => lines.value.find((line) => line.productId === productId)

  const addProduct = (product: BudgetCatalogProduct) => {
    if (addedProductIds.value.has(product.id)) return
    lines.value.push(buildBudgetLine(product))
  }

  const removeLine = (productId: string) => {
    lines.value = lines.value.filter((line) => line.productId !== productId)
  }

  const updateLine = (productId: string, patch: BudgetLinePatch) => {
    const line = findLine(productId)
    if (!line) return

    Object.assign(line, pickValid(patch, LINE_VALIDATORS))
    line.priceSource = resolvePriceSource(line.price, line.prices.rate)
  }

  const applyPrice = (productId: string, price: number) => {
    updateLine(productId, { price })
  }

  const updateGeneralDiscount = (patch: Partial<BudgetGeneralDiscount>) => {
    generalDiscount.value = {
      ...generalDiscount.value,
      ...pickValid(patch, GENERAL_DISCOUNT_VALIDATORS)
    }
  }

  return {
    lines,
    generalDiscount,
    summary,
    addedProductIds,
    belowMinimumCount,
    overStockCount,
    hasErrors,
    addProduct,
    removeLine,
    updateLine,
    applyPrice,
    updateGeneralDiscount
  }
}
