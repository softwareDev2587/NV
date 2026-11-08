import { buildBudgetDocumentFromDetail, type BudgetDocument } from '../../domain'
import { budgetsRepository } from '../../infra'
import { useBudgetPdf } from './useBudgetPdf'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useBudgetPreview = () => {
  const { t } = useI18n()
  const { showError } = useErrorToast()
  const { generateBlob, download, loadingAction } = useBudgetPdf()
  const repository = budgetsRepository()

  const previewBlob = ref<Blob | null>(null)
  const previewLoading = ref(false)
  const loadingBudgetId = ref<string | null>(null)
  const previewDocument = ref<BudgetDocument | null>(null)

  const openPreview = async (budgetId: string) => {
    if (previewLoading.value) return
    previewLoading.value = true
    loadingBudgetId.value = budgetId
    try {
      const detail = await repository.getBudget(budgetId)
      const document = buildBudgetDocumentFromDetail(detail, t('budgets.list.pendingClient'))
      // Si falla la generación, useBudgetPdf ya muestra el toast y devuelve null.
      const blob = await generateBlob(document)
      if (!blob) return
      previewDocument.value = document
      previewBlob.value = blob
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      previewLoading.value = false
      loadingBudgetId.value = null
    }
  }

  const downloadPreview = () => {
    if (previewDocument.value) download(previewDocument.value)
  }

  return {
    previewBlob,
    previewLoading,
    loadingBudgetId,
    downloading: computed(() => loadingAction.value === 'download'),
    openPreview,
    downloadPreview
  }
}
