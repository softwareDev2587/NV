import {
  buildBudgetLine,
  calculateBudgetSummary,
  isValidAmount,
  isValidPercent,
  isValidQuantity,
  resolvePriceSource,
  type BudgetCatalogProduct,
  type BudgetGeneralDiscount,
  type BudgetLine,
  type BudgetLineEditableField,
  type BudgetLinePatch
} from '../../domain'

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
  patch: Record<string, unknown>,
  validators: Record<T, (value: number) => boolean>
): Partial<Record<T, number>> => {
  return Object.fromEntries(
    Object.entries(patch).filter(([field, value]) => {
      const validator = validators[field as T]
      return typeof value === 'number' && !!validator && validator(value)
    })
  ) as Partial<Record<T, number>>
}

export const useBudgetLines = () => {
  const lines = ref<BudgetLine[]>([])
  const generalDiscount = ref<BudgetGeneralDiscount>({ percent: 0, amount: 0 })

  const summary = computed(() => calculateBudgetSummary(lines.value, generalDiscount.value))
  const addedProductIds = computed(() => new Set(lines.value.map((line) => line.productId)))
  const belowMinimumCount = computed(() => summary.value.belowMinimumIds.size)
  const hasErrors = computed(() => belowMinimumCount.value > 0)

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

    // El modo cambia la unidad del precio: se conserva la cantidad y el precio vuelve a la tarifa.
    if (
      patch.saleMode &&
      patch.saleMode !== line.saleMode &&
      line.saleModes.includes(patch.saleMode)
    ) {
      line.saleMode = patch.saleMode
      line.price = line.prices.rate
      line.priceSource = 'rate'
    }

    Object.assign(line, pickValid(patch, LINE_VALIDATORS))
    line.priceSource = resolvePriceSource(line.price, line.prices.rate)
  }

  const reset = () => {
    lines.value = []
    generalDiscount.value = { percent: 0, amount: 0 }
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
    hasErrors,
    addProduct,
    removeLine,
    updateLine,
    applyPrice,
    updateGeneralDiscount,
    reset
  }
}
