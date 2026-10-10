import type { ClaimProduct } from '../../domain'

export type SubmitClaimItemCommand = {
  product: ClaimProduct
  incidentReasonId: string
  description: string
  photos: File[]
}

export type SubmitClaimCommand = {
  deliveryNoteNumber: string
  items: SubmitClaimItemCommand[]
}
