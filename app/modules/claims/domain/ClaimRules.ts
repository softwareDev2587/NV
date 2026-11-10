import { CLAIM_LIMITS, isAcceptedClaimPhoto } from './ClaimLimits'
import { isAffectedUnitsValid, type ClaimProduct } from './ClaimProduct'
import { claimReasonRequiresPhotos, type ClaimReason } from './ClaimReason'

// Borrador de la incidencia de un producto, tal y como lo rellena el cliente en el paso 3
export type IncidentDraft = {
  incidentReasonId: string
  affectedUnits: number | null
  description: string
  photos: File[]
}

export type ClaimPhotoError =
  | 'claims.step3.photoTypeError'
  | 'claims.step3.photoSizeError'
  | 'claims.step3.photoLimitError'
  | 'claims.step3.photoClaimLimitError'
  | 'claims.step3.photoTotalSizeError'

const DELIVERY_NOTE_NUMBER_PATTERN = /^\d+$/

export const isDeliveryNoteNumberValid = (deliveryNoteNumber: string): boolean =>
  DELIVERY_NOTE_NUMBER_PATTERN.test(deliveryNoteNumber.trim())

export const isClaimSelectionValid = (selectedCount: number): boolean =>
  selectedCount > 0 && selectedCount <= CLAIM_LIMITS.maxItems

export const isIncidentDraftComplete = (
  draft: IncidentDraft | undefined,
  product: ClaimProduct,
  reason: ClaimReason | undefined
): boolean => {
  if (!draft || draft.incidentReasonId.length === 0) return false
  if (!isAffectedUnitsValid(draft.affectedUnits, product.units)) return false

  const description = draft.description.trim()
  if (!reason || description.length === 0) return false
  if (description.length > CLAIM_LIMITS.maxDescriptionLength) return false

  return !claimReasonRequiresPhotos(reason.incidentReason) || draft.photos.length > 0
}

// Comprueba las fotos nuevas de un producto frente a las que ya tiene y a las de toda la reclamación.
// Devuelve la clave i18n del primer límite incumplido, o null si se pueden añadir
export const validateClaimPhotos = (
  files: File[],
  productPhotos: File[],
  claimPhotos: File[]
): ClaimPhotoError | null => {
  if (!files.every(isAcceptedClaimPhoto)) return 'claims.step3.photoTypeError'

  if (files.some((file) => file.size > CLAIM_LIMITS.maxPhotoSizeBytes)) {
    return 'claims.step3.photoSizeError'
  }

  if (productPhotos.length + files.length > CLAIM_LIMITS.maxPhotosPerProduct) {
    return 'claims.step3.photoLimitError'
  }

  if (claimPhotos.length + files.length > CLAIM_LIMITS.maxPhotosPerClaim) {
    return 'claims.step3.photoClaimLimitError'
  }

  const totalSize = [...claimPhotos, ...files].reduce((total, photo) => total + photo.size, 0)

  if (totalSize > CLAIM_LIMITS.maxTotalPhotoSizeBytes) return 'claims.step3.photoTotalSizeError'

  return null
}
