import type { ClaimReasonDto } from '../infra/dto/ClaimReasonDto'

export type ClaimReason = {
  id: string
  incidentReason: string
}

export const buildClaimReason = (dto: ClaimReasonDto): ClaimReason => {
  return {
    id: dto.id,
    incidentReason: dto.incidentReason
  }
}

// Regla de negocio: solo estos motivos admiten (y exigen) fotos en el paso 3.
const CODES_WITH_PHOTOS = new Set(['damaged_or_defective', 'other_issue'])

export const claimReasonRequiresPhotos = (incidentReason: string): boolean => {
  return CODES_WITH_PHOTOS.has(incidentReason)
}
