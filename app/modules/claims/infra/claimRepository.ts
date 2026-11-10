import {
  buildClaimReason,
  buildClaimReceipt,
  buildDeliveryNote,
  type DeliveryNote,
  type ClaimReason,
  type ClaimReceipt
} from '../domain'
import type { DeliveryNoteDto } from './dto/DeliveryNoteDto'
import type { ClaimReasonDto } from './dto/ClaimReasonDto'
import type { ClaimReceiptDto } from './dto/ClaimReceiptDto'
import type { VerifyDeliveryNoteQuery } from './queries/VerifyDeliveryNoteQuery'
import type { SubmitClaimCommand } from './command/SubmitClaimCommand'
import { CLAIMS_API_PATHS } from './claimsApiPaths'

export const claimRepository = () => {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  const useMocks = config.public.useClaimMocks
  // Import dinámico: el mock solo entra en el bundle como chunk aparte y se carga con el flag activo
  const loadMock = async () => (await import('./mock/claimMock')).claimMock

  const verifyDeliveryNote = async (query: VerifyDeliveryNoteQuery): Promise<DeliveryNote> => {
    const response = useMocks
      ? await (await loadMock()).verifyDeliveryNote(query)
      : await $api<DeliveryNoteDto>(CLAIMS_API_PATHS.verifyDeliveryNote, {
          method: 'GET',
          query
        })

    return buildDeliveryNote(response)
  }

  const getClaimReasons = async (): Promise<ClaimReason[]> => {
    const response = useMocks
      ? await (await loadMock()).getClaimReasons()
      : await $api<ClaimReasonDto[]>(CLAIMS_API_PATHS.claimReasons, {
          method: 'GET'
        })

    return response.map((reason) => buildClaimReason(reason))
  }

  const submitClaim = async (command: SubmitClaimCommand): Promise<ClaimReceipt> => {
    if (useMocks) {
      const response = await (await loadMock()).submitClaim(command)

      return buildClaimReceipt(response)
    }

    const formData = new FormData()
    formData.append('deliveryNoteSeries', command.deliveryNoteSeries)
    formData.append('deliveryNoteNumber', command.deliveryNoteNumber)
    formData.append(
      'items',
      JSON.stringify(
        command.items.map(({ product, incidentReasonId, affectedUnits, description }) => ({
          productId: product.id,
          incidentReasonId,
          affectedUnits,
          description
        }))
      )
    )
    command.items.forEach(({ product, photos }) => {
      photos.forEach((photo) => formData.append(`photos_${product.id}`, photo, photo.name))
    })

    const response = await $api<ClaimReceiptDto>(CLAIMS_API_PATHS.submit, {
      method: 'POST',
      headers: { 'Idempotency-Key': command.idempotencyKey },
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
