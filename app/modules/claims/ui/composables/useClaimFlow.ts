import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'
import { claimRepository } from '../../infra'
import {
  buildClaimFieldErrors,
  CLAIM_LIMITS,
  claimReasonRequiresPhotos,
  isAcceptedClaimPhoto,
  isAffectedUnitsValid,
  type ClaimFieldErrors,
  type ClaimItemField,
  type ClaimReason,
  type DeliveryNote
} from '../../domain'

export type ClaimStep = 1 | 2 | 3 | 4

export type IncidentDraft = {
  incidentReasonId: string
  affectedUnits: number | null
  description: string
  photos: File[]
}

const DEFAULT_RETRY_AFTER_SECONDS = 60
const DELIVERY_NOTE_NUMBER_PATTERN = /^\d+$/

export const useClaimFlow = () => {
  const { showError } = useErrorToast()
  const { te } = useI18n()
  const repository = claimRepository()

  const step = ref<ClaimStep>(1)
  const deliveryNoteSeries = ref('')
  const deliveryNoteNumber = ref('')
  const deliveryNote = ref<DeliveryNote | null>(null)
  const claimReasons = ref<ClaimReason[]>([])
  const selectedProductIds = ref<string[]>([])
  const incidentDrafts = ref<Record<string, IncidentDraft>>({})
  const fieldErrors = ref<ClaimFieldErrors>({})
  const idempotencyKey = ref('')
  const trackingNumber = ref('')
  const loading = ref(false)
  const reasonsLoading = ref(false)
  const reasonsLoaded = ref(false)
  const hasError = ref(false)

  const products = computed(() => deliveryNote.value?.products ?? [])

  const findReasonById = (incidentReasonId: string) =>
    claimReasons.value.find((reason) => reason.id === incidentReasonId)

  const canContinueStep1 = computed(
    () =>
      deliveryNoteSeries.value.trim().length > 0 &&
      DELIVERY_NOTE_NUMBER_PATTERN.test(deliveryNoteNumber.value.trim())
  )
  const canContinueStep2 = computed(
    () =>
      selectedProductIds.value.length > 0 &&
      selectedProductIds.value.length <= CLAIM_LIMITS.maxItems
  )
  const selectedProducts = computed(() =>
    products.value.filter((product) => selectedProductIds.value.includes(product.id))
  )
  const canSubmit = computed(
    () =>
      selectedProducts.value.length > 0 &&
      selectedProducts.value.every((product) => {
        const draft = incidentDrafts.value[product.id]
        if (!draft || draft.incidentReasonId.length === 0) return false
        if (!isAffectedUnitsValid(draft.affectedUnits, product.units)) return false

        const reason = findReasonById(draft.incidentReasonId)
        const description = draft.description.trim()
        if (!reason || description.length === 0) return false
        if (description.length > CLAIM_LIMITS.maxDescriptionLength) return false

        return !claimReasonRequiresPhotos(reason.incidentReason) || draft.photos.length > 0
      })
  )

  watch([deliveryNoteSeries, deliveryNoteNumber], () => {
    hasError.value = false
  })

  // Cualquier cambio en los datos del envío invalida la clave de idempotencia.
  watch(
    [deliveryNoteSeries, deliveryNoteNumber, selectedProductIds, incidentDrafts],
    () => {
      idempotencyKey.value = ''
    },
    { deep: true }
  )

  const getErrorCode = (error: FetchError<Error>) => {
    const status = error.statusCode ?? error.response?.status

    return error.data?.errorCode || (status === 429 ? 'RATE_LIMITED' : '')
  }

  const getRetryAfterSeconds = (error: FetchError<Error>) => {
    const seconds = Number.parseInt(error.response?.headers?.get('Retry-After') ?? '', 10)

    return Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_SECONDS
  }

  const showClaimError = (error: FetchError<Error>, fallbackCode = '') => {
    const errorCode = getErrorCode(error) || fallbackCode
    const key = `claims.errors.${errorCode}`

    showError(
      te(key) ? key : errorCode,
      errorCode === 'RATE_LIMITED' ? { seconds: getRetryAfterSeconds(error) } : undefined
    )
  }

  const verifyDeliveryNote = async () => {
    if (!canContinueStep1.value) return

    loading.value = true
    hasError.value = false

    try {
      deliveryNote.value = await repository.verifyDeliveryNote({
        deliveryNoteSeries: deliveryNoteSeries.value.trim(),
        deliveryNoteNumber: deliveryNoteNumber.value.trim()
      })
      step.value = 2
    } catch (err) {
      const error = err as FetchError<Error>

      if (error.data?.errorCode === 'DELIVERY_NOTE_NOT_FOUND') {
        hasError.value = true
      } else {
        showClaimError(error)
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
      showClaimError(err as FetchError<Error>)
    } finally {
      reasonsLoading.value = false
    }
  }

  const clearFieldError = (productId: string, field: ClaimItemField) => {
    const { [field]: _removed, ...rest } = fieldErrors.value[productId] ?? {}
    if (!_removed) return

    fieldErrors.value[productId] = rest
  }

  const toggleProduct = (productId: string) => {
    const index = selectedProductIds.value.indexOf(productId)

    if (index === -1) {
      selectedProductIds.value.push(productId)
      incidentDrafts.value[productId] = {
        incidentReasonId: '',
        affectedUnits: null,
        description: '',
        photos: []
      }
      return
    }

    selectedProductIds.value.splice(index, 1)
    incidentDrafts.value = Object.fromEntries(
      Object.entries(incidentDrafts.value).filter(([id]) => id !== productId)
    )
    fieldErrors.value = Object.fromEntries(
      Object.entries(fieldErrors.value).filter(([id]) => id !== productId)
    )
  }

  const updateReason = (productId: string, incidentReasonId: string) => {
    const draft = incidentDrafts.value[productId]
    if (!draft) return

    draft.incidentReasonId = incidentReasonId
    clearFieldError(productId, 'incidentReasonId')

    const reason = findReasonById(incidentReasonId)
    if (!reason || !claimReasonRequiresPhotos(reason.incidentReason)) {
      draft.photos = []
      clearFieldError(productId, 'photos')
    }
  }

  const updateAffectedUnits = (productId: string, affectedUnits: number | null) => {
    const draft = incidentDrafts.value[productId]
    if (!draft) return

    draft.affectedUnits = affectedUnits
    clearFieldError(productId, 'affectedUnits')
  }

  const updateDescription = (productId: string, description: string) => {
    const draft = incidentDrafts.value[productId]
    if (!draft) return

    draft.description = description
    clearFieldError(productId, 'description')
  }

  const addPhotos = (productId: string, files: File[]) => {
    const draft = incidentDrafts.value[productId]
    if (!draft || files.length === 0) return

    if (!files.every(isAcceptedClaimPhoto)) {
      showError('claims.step3.photoTypeError')
      return
    }

    if (files.some((file) => file.size > CLAIM_LIMITS.maxPhotoSizeBytes)) {
      showError('claims.step3.photoSizeError')
      return
    }

    if (draft.photos.length + files.length > CLAIM_LIMITS.maxPhotosPerProduct) {
      showError('claims.step3.photoLimitError')
      return
    }

    const allPhotos = Object.values(incidentDrafts.value).flatMap((item) => item.photos)

    if (allPhotos.length + files.length > CLAIM_LIMITS.maxPhotosPerClaim) {
      showError('claims.step3.photoClaimLimitError')
      return
    }

    const totalSize = [...allPhotos, ...files].reduce((total, photo) => total + photo.size, 0)

    if (totalSize > CLAIM_LIMITS.maxTotalPhotoSizeBytes) {
      showError('claims.step3.photoTotalSizeError')
      return
    }

    draft.photos.push(...files)
    clearFieldError(productId, 'photos')
  }

  const removePhoto = (productId: string, index: number) => {
    incidentDrafts.value[productId]?.photos.splice(index, 1)
    clearFieldError(productId, 'photos')
  }

  const goToStep = (target: ClaimStep) => {
    step.value = target

    if (target === 3) {
      loadClaimReasons()
    }
  }

  const submitClaim = async () => {
    if (!canSubmit.value || !deliveryNote.value) return

    if (!idempotencyKey.value) {
      idempotencyKey.value = crypto.randomUUID()
    }

    const submittedProducts = selectedProducts.value

    loading.value = true

    try {
      const receipt = await repository.submitClaim({
        deliveryNoteSeries: deliveryNote.value.series,
        deliveryNoteNumber: deliveryNote.value.number,
        idempotencyKey: idempotencyKey.value,
        items: submittedProducts.map((product) => ({
          product,
          incidentReasonId: incidentDrafts.value[product.id]?.incidentReasonId ?? '',
          affectedUnits: incidentDrafts.value[product.id]?.affectedUnits ?? 0,
          description: incidentDrafts.value[product.id]?.description.trim() ?? '',
          photos: incidentDrafts.value[product.id]?.photos ?? []
        }))
      })

      reset()
      trackingNumber.value = receipt.trackingNumber
      step.value = 4
    } catch (err) {
      const error = err as FetchError<Error>
      const errors = error.data?.errors

      if (getErrorCode(error) === 'CLAIM_VALIDATION_ERROR' && errors) {
        fieldErrors.value = buildClaimFieldErrors(
          errors,
          submittedProducts.map((product) => product.id)
        )

        if (errors['Idempotency-Key']) {
          idempotencyKey.value = ''
        }
      }

      showClaimError(error, 'CLAIM_SUBMIT_FAILED')
    } finally {
      loading.value = false
    }
  }

  const reset = () => {
    step.value = 1
    deliveryNoteSeries.value = ''
    deliveryNoteNumber.value = ''
    deliveryNote.value = null
    selectedProductIds.value = []
    trackingNumber.value = ''
    hasError.value = false
    incidentDrafts.value = {}
    fieldErrors.value = {}
    idempotencyKey.value = ''
  }

  return {
    step,
    deliveryNoteSeries,
    deliveryNoteNumber,
    deliveryNote,
    products,
    claimReasons,
    selectedProductIds,
    selectedProducts,
    incidentDrafts,
    fieldErrors,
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
    updateAffectedUnits,
    updateDescription,
    addPhotos,
    removePhoto,
    goToStep,
    submitClaim,
    reset
  }
}
