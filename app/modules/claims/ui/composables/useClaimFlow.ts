import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'
import { claimRepository } from '../../infra'
import { claimReasonRequiresPhotos, type ClaimProduct, type ClaimReason } from '../../domain'

export type ClaimStep = 1 | 2 | 3 | 4

export type IncidentDraft = {
  incidentReasonId: string
  description: string
  photos: File[]
}

const MAX_PHOTOS = 3
const MAX_PHOTO_SIZE = 10 * 1024 * 1024

export const useClaimFlow = () => {
  const { showError } = useErrorToast()
  const repository = claimRepository()

  const step = ref<ClaimStep>(1)
  const deliveryNoteNumber = ref('')
  const products = ref<ClaimProduct[]>([])
  const claimReasons = ref<ClaimReason[]>([])
  const selectedProductIds = ref<string[]>([])
  const incidentDrafts = ref<Record<string, IncidentDraft>>({})
  const trackingNumber = ref('')
  const loading = ref(false)
  const reasonsLoading = ref(false)
  const reasonsLoaded = ref(false)
  const hasError = ref(false)

  const findReasonById = (incidentReasonId: string) =>
    claimReasons.value.find((reason) => reason.id === incidentReasonId)

  const canContinueStep1 = computed(() => deliveryNoteNumber.value.trim().length > 0)
  const canContinueStep2 = computed(() => selectedProductIds.value.length > 0)
  const selectedProducts = computed(() =>
    products.value.filter((product) => selectedProductIds.value.includes(product.id))
  )
  const canSubmit = computed(
    () =>
      selectedProducts.value.length > 0 &&
      selectedProducts.value.every((product) => {
        const draft = incidentDrafts.value[product.id]
        if (!draft || draft.incidentReasonId.length === 0) return false

        const reason = findReasonById(draft.incidentReasonId)
        if (!reason || draft.description.trim().length === 0) return false

        return !claimReasonRequiresPhotos(reason.incidentReason) || draft.photos.length > 0
      })
  )

  watch(deliveryNoteNumber, () => {
    hasError.value = false
  })

  const verifyDeliveryNote = async () => {
    if (!canContinueStep1.value) return

    loading.value = true
    hasError.value = false

    try {
      products.value = await repository.verifyDeliveryNote({
        deliveryNoteNumber: deliveryNoteNumber.value.trim()
      })
      step.value = 2
    } catch (err) {
      const error = err as FetchError<Error>

      if (error.data?.errorCode === 'DELIVERY_NOTE_NOT_FOUND') {
        hasError.value = true
      } else {
        showError(error.data?.errorCode || '')
      }
    } finally {
      loading.value = false
    }
  }

  const loadClaimReasons = async () => {
    if (reasonsLoaded.value || reasonsLoading.value) return

    reasonsLoading.value = true

    try {
      claimReasons.value = await repository.getClaimReasons()
      reasonsLoaded.value = true
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      reasonsLoading.value = false
    }
  }

  const toggleProduct = (productId: string) => {
    const index = selectedProductIds.value.indexOf(productId)

    if (index === -1) {
      selectedProductIds.value.push(productId)
      incidentDrafts.value[productId] = { incidentReasonId: '', description: '', photos: [] }
      return
    }

    selectedProductIds.value.splice(index, 1)
    incidentDrafts.value = Object.fromEntries(
      Object.entries(incidentDrafts.value).filter(([id]) => id !== productId)
    )
  }

  const updateReason = (productId: string, incidentReasonId: string) => {
    const draft = incidentDrafts.value[productId]
    if (!draft) return

    draft.incidentReasonId = incidentReasonId

    const reason = findReasonById(incidentReasonId)
    if (!reason || !claimReasonRequiresPhotos(reason.incidentReason)) {
      draft.photos = []
    }
  }

  const updateDescription = (productId: string, description: string) => {
    const draft = incidentDrafts.value[productId]
    if (!draft) return

    draft.description = description
  }

  const addPhotos = (productId: string, files: File[]) => {
    const draft = incidentDrafts.value[productId]
    if (!draft || files.length === 0) return

    if (files.some((file) => file.size > MAX_PHOTO_SIZE)) {
      showError('claims.step3.photoSizeError')
      return
    }

    if (draft.photos.length + files.length > MAX_PHOTOS) {
      showError('claims.step3.photoLimitError')
      return
    }

    draft.photos.push(...files)
  }

  const removePhoto = (productId: string, index: number) => {
    incidentDrafts.value[productId]?.photos.splice(index, 1)
  }

  const goToStep = (target: ClaimStep) => {
    step.value = target

    if (target === 3) {
      loadClaimReasons()
    }
  }

  const submitClaim = async () => {
    if (!canSubmit.value) return

    loading.value = true

    try {
      const receipt = await repository.submitClaim({
        deliveryNoteNumber: deliveryNoteNumber.value.trim(),
        items: selectedProducts.value.map((product) => ({
          product,
          incidentReasonId: incidentDrafts.value[product.id]?.incidentReasonId ?? '',
          description: incidentDrafts.value[product.id]?.description.trim() ?? '',
          photos: incidentDrafts.value[product.id]?.photos ?? []
        }))
      })

      trackingNumber.value = receipt.trackingNumber
      step.value = 4
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || 'CLAIM_SUBMIT_FAILED')
    } finally {
      loading.value = false
    }
  }

  const reset = () => {
    step.value = 1
    deliveryNoteNumber.value = ''
    products.value = []
    selectedProductIds.value = []
    trackingNumber.value = ''
    hasError.value = false
    incidentDrafts.value = {}
  }

  return {
    step,
    deliveryNoteNumber,
    products,
    claimReasons,
    selectedProductIds,
    selectedProducts,
    incidentDrafts,
    trackingNumber,
    loading,
    reasonsLoading,
    hasError,
    canContinueStep1,
    canContinueStep2,
    canSubmit,
    verifyDeliveryNote,
    loadClaimReasons,
    toggleProduct,
    updateReason,
    updateDescription,
    addPhotos,
    removePhoto,
    goToStep,
    submitClaim,
    reset
  }
}
