import type { DeliveryNoteDto } from '../dto/DeliveryNoteDto'
import type { ClaimReasonDto } from '../dto/ClaimReasonDto'
import type { ClaimReceiptDto } from '../dto/ClaimReceiptDto'
import type { VerifyDeliveryNoteQuery } from '../queries/VerifyDeliveryNoteQuery'
import type { SubmitClaimCommand } from '../command/SubmitClaimCommand'

const MOCK_DELAY_MS = 600

const MOCK_PRODUCTS: DeliveryNoteDto['products'] = [
  { id: '1', name: 'Aceite de oliva virgen extra 5L', reference: 'AOV-500', units: 4 },
  { id: '2', name: 'Jamón ibérico de cebo loncheado', reference: 'JB-100', units: 10 },
  { id: '3', name: 'Queso manchego curado 3kg', reference: 'QMC-300', units: 2 },
  { id: '4', name: 'Anchoas del Cantábrico 00', reference: 'ANC-050', units: 12 }
]

const MOCK_CLAIM_REASONS: ClaimReasonDto[] = [
  { id: '1', incidentReason: 'damaged_or_defective' },
  { id: '2', incidentReason: 'incorrect_price' },
  { id: '3', incidentReason: 'incorrect_quantity' },
  { id: '4', incidentReason: 'not_what_i_ordered' },
  { id: '5', incidentReason: 'product_has_not_arrived' },
  { id: '6', incidentReason: 'other_issue' }
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const buildTrackingNumber = () => `RMA-${Math.floor(100000 + Math.random() * 900000)}`

export const claimMock = {
  verifyDeliveryNote: async ({
    deliveryNoteNumber
  }: VerifyDeliveryNoteQuery): Promise<DeliveryNoteDto> => {
    await wait(MOCK_DELAY_MS)

    if (!deliveryNoteNumber || deliveryNoteNumber.startsWith('0')) {
      throw createError({
        statusCode: 404,
        data: { errorCode: 'DELIVERY_NOTE_NOT_FOUND' }
      })
    }

    return {
      deliveryNoteNumber,
      products: MOCK_PRODUCTS
    }
  },

  getClaimReasons: async (): Promise<ClaimReasonDto[]> => {
    await wait(MOCK_DELAY_MS)

    return MOCK_CLAIM_REASONS
  },

  submitClaim: async (_command: SubmitClaimCommand): Promise<ClaimReceiptDto> => {
    await wait(MOCK_DELAY_MS)

    return {
      trackingNumber: buildTrackingNumber()
    }
  }
}
