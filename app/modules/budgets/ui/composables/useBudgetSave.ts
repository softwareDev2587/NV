import type { FetchError } from 'ofetch'
import type { BudgetDetail } from '../../domain'
import { budgetsRepository, type CreateBudgetCommand } from '../../infra'
import type { Error } from '~/modules/shared/infra/Error'
import { getErrorCode } from '~/modules/shared/utils/errors'

type BudgetSaveError = Error & {
  context?: { productIds?: string[] }
  errors?: Record<string, string[]>
}

// Errores 422 que señalan líneas concretas; el resto solo muestran el toast.
const LINE_ERROR_CODES = [
  'BUDGET_PRODUCT_NOT_QUOTABLE',
  'BUDGET_BELOW_MINIMUM_PRICE',
  'BUDGET_SALE_MODE_NOT_ALLOWED',
  'BUDGET_PROMOTION_NOT_APPLICABLE',
  'BUDGET_PROMOTION_NOT_DEFAULT'
]

export const useBudgetSave = () => {
  const { showError } = useErrorToast()
  const repository = budgetsRepository()

  const savedBudget = ref<BudgetDetail | null>(null)
  const saving = ref(false)
  // productId → errorCode del rechazo del servidor
  const rejectedLines = ref<Record<string, string>>({})
  const rejectedProductIds = computed(() => new Set(Object.keys(rejectedLines.value)))

  const clearRejected = (productId: string) => {
    if (!(productId in rejectedLines.value)) return
    const { [productId]: _removed, ...rest } = rejectedLines.value
    rejectedLines.value = rest
  }

  const save = async (command: CreateBudgetCommand): Promise<boolean> => {
    if (saving.value || savedBudget.value) return false
    saving.value = true
    rejectedLines.value = {}
    try {
      savedBudget.value = await repository.createBudget(command)
      return true
    } catch (err) {
      const { data } = err as FetchError<BudgetSaveError>
      const errorCode = getErrorCode(err)
      if (LINE_ERROR_CODES.includes(errorCode)) {
        rejectedLines.value = Object.fromEntries(
          (data?.context?.productIds ?? []).map((id) => [id, errorCode])
        )
      }
      // El backend actual exige clientId: avisa de que el cliente libre aún no está soportado.
      const isPendingFreeClient =
        errorCode === 'BUDGET_INVALID' && !!command.clientName && !command.clientId
      showError(isPendingFreeClient ? 'budgets.header.freeClientPending' : errorCode)
      return false
    } finally {
      saving.value = false
    }
  }

  // «Nuevo presupuesto»: se olvida el guardado y el formulario vuelve a ser editable.
  const reset = () => {
    savedBudget.value = null
    rejectedLines.value = {}
  }

  return {
    savedBudget,
    saving,
    rejectedLines,
    rejectedProductIds,
    save,
    clearRejected,
    reset
  }
}
