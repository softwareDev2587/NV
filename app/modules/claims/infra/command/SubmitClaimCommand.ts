import type { ClaimProduct } from '../../domain'

export type SubmitClaimItemCommand = {
  product: ClaimProduct
  description: string
  photos: File[]
}

export type SubmitClaimCommand = {
  deliveryNoteNumber: string
  items: SubmitClaimItemCommand[]
}
