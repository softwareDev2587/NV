import {
  buildBudgetLine,
  calculateBudgetSummary,
  canChoosePromotion,
  isValidAmount,
  isValidPercent,
  isValidQuantity,
  resolveLineReference,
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

  // Promoción elegida válida: solo sin precio especial ni predeterminada, y de las vigentes.
  const isValidPromotionChoice = (line: BudgetLine, promotionId: string | null) =>
    canChoosePromotion(line) &&
    (promotionId === null || line.promotions.some((promotion) => promotion.id === promotionId))

  const updateLine = (productId: string, patch: BudgetLinePatch) => {
    const line = findLine(productId)
    if (!line) return

    // El modo y la promoción cambian el origen o la unidad del precio: el precio vuelve a la
    // referencia, también desde «Libre». La cantidad se conserva.
    let resetPrice = false
    if (
      patch.saleMode &&
      patch.saleMode !== line.saleMode &&
      line.saleModes.includes(patch.saleMode)
    ) {
      line.saleMode = patch.saleMode
      resetPrice = true
    }
    if (
      patch.promotionId !== undefined &&
      patch.promotionId !== line.promotionId &&
      isValidPromotionChoice(line, patch.promotionId)
    ) {
      line.promotionId = patch.promotionId
      resetPrice = true
    }

    const valid = pickValid(patch, LINE_VALIDATORS)
    Object.assign(line, valid)

    // Mientras el precio no se haya editado a mano sigue a la referencia (cantidad, tramo).
    const reference = resolveLineReference(line)
    if (valid.price !== undefined) {
      line.priceSource = resolvePriceSource(line.price, reference)
    } else if (resetPrice || line.priceSource !== 'free') {
      line.price = reference.price
      line.priceSource = reference.source
    }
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
