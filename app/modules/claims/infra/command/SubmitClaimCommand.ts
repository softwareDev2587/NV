import type { ClaimProduct } from '../../domain'

export type SubmitClaimItemCommand = {
  product: ClaimProduct
  incidentReasonId: string
  affectedUnits: number
  description: string
  photos: File[]
}

export type SubmitClaimCommand = {
  deliveryNoteSeries: string
  deliveryNoteNumber: string
  idempotencyKey: string
  items: SubmitClaimItemCommand[]
}
