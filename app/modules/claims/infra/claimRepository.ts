import {
  buildClaimProduct,
  buildClaimReason,
  buildClaimReceipt,
  type ClaimProduct,
  type ClaimReason,
  type ClaimReceipt
} from '../domain'
import type { DeliveryNoteDto } from './dto/DeliveryNoteDto'
import type { ClaimReasonDto } from './dto/ClaimReasonDto'
import type { ClaimReceiptDto } from './dto/ClaimReceiptDto'
import type { VerifyDeliveryNoteQuery } from './queries/VerifyDeliveryNoteQuery'
import type { SubmitClaimCommand } from './command/SubmitClaimCommand'
import { CLAIMS_API_PATHS } from './claimsApiPaths'
import { claimMock } from './mock/claimMock'

export const claimRepository = () => {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  const useMocks = config.public.useClaimMocks

  const verifyDeliveryNote = async (query: VerifyDeliveryNoteQuery): Promise<ClaimProduct[]> => {
    const response = useMocks
      ? await claimMock.verifyDeliveryNote(query)
      : await $api<DeliveryNoteDto>(CLAIMS_API_PATHS.verifyDeliveryNote, {
          method: 'GET',
          query
        })

    return response.products.map((product) => buildClaimProduct(product))
  }

  const getClaimReasons = async (): Promise<ClaimReason[]> => {
    const response = useMocks
      ? await claimMock.getClaimReasons()
      : await $api<ClaimReasonDto[]>(CLAIMS_API_PATHS.claimReasons, {
          method: 'GET'
        })

    return response.map((reason) => buildClaimReason(reason))
  }

  const submitClaim = async (command: SubmitClaimCommand): Promise<ClaimReceipt> => {
    if (useMocks) {
      const response = await claimMock.submitClaim(command)

      return buildClaimReceipt(response)
    }

    const formData = new FormData()
    formData.append('deliveryNoteNumber', command.deliveryNoteNumber)
    formData.append(
      'items',
      JSON.stringify(
        command.items.map(({ product, incidentReasonId, description }) => ({
          productId: product.id,
          incidentReasonId,
          description
        }))
      )
    )
    command.items.forEach(({ product, photos }) => {
      photos.forEach((photo) => formData.append(`photos_${product.id}`, photo))
    })

    const response = await $api<ClaimReceiptDto>(CLAIMS_API_PATHS.submit, {
      method: 'POST',
      body: formData
    })

    return buildClaimReceipt(response)
  }

  return {
    verifyDeliveryNote,
    getClaimReasons,
    submitClaim
  }
}
