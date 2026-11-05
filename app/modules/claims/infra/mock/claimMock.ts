import type { DeliveryNoteDto } from '../dto/DeliveryNoteDto'
import type { ClaimReasonDto } from '../dto/ClaimReasonDto'
import type { ClaimReceiptDto } from '../dto/ClaimReceiptDto'
import type { VerifyDeliveryNoteQuery } from '../queries/VerifyDeliveryNoteQuery'
import type { SubmitClaimCommand } from '../command/SubmitClaimCommand'

const MOCK_DELAY_MS = 600

const NOT_FOUND_NUMBER = '99999'
const EMPTY_NUMBER = '11111'

const MOCK_PRODUCTS: DeliveryNoteDto['products'] = [
  {
    id: '3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1001',
    name: 'Aceite de oliva virgen extra 5L ',
    reference: 'AOV-500',
    units: 4
  },
  {
    id: '3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1002',
    name: 'Jamón ibérico de cebo loncheado',
    reference: 'JB-100',
    units: 10
  },
  {
    id: '3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1003',
    name: 'Queso manchego curado 3kg',
    reference: 'QMC-300',
    units: 2.5
  },
  {
    id: '3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1004',
    name: 'Anchoas del Cantábrico 00',
    reference: 'ANC-050',
    units: 12
  }
]

// TODO: sustituir por los UUID reales del documento de backend (claims-frontend-api.md)
const MOCK_CLAIM_REASONS: ClaimReasonDto[] = [
  { id: '7a0d9c11-0000-4000-8000-000000000001', incidentReason: 'damaged_or_defective' },
  { id: '7a0d9c11-0000-4000-8000-000000000002', incidentReason: 'incorrect_price' },
  { id: '7a0d9c11-0000-4000-8000-000000000003', incidentReason: 'incorrect_quantity' },
  { id: '7a0d9c11-0000-4000-8000-000000000004', incidentReason: 'not_what_i_ordered' },
  { id: '7a0d9c11-0000-4000-8000-000000000005', incidentReason: 'product_has_not_arrived' },
  { id: '7a0d9c11-0000-4000-8000-000000000006', incidentReason: 'other_issue' }
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const buildTrackingNumber = () => `RMA-${Math.floor(100000 + Math.random() * 900000)}`

export const claimMock = {
  verifyDeliveryNote: async ({
    deliveryNoteSeries,
    deliveryNoteNumber
  }: VerifyDeliveryNoteQuery): Promise<DeliveryNoteDto> => {
    await wait(MOCK_DELAY_MS)

    const normalizedNumber = deliveryNoteNumber.replace(/^0+/, '')

    if (normalizedNumber === NOT_FOUND_NUMBER) {
      throw createError({
        statusCode: 404,
        data: { errorCode: 'DELIVERY_NOTE_NOT_FOUND' }
      })
    }

    return {
      deliveryNoteSeries,
      deliveryNoteNumber: normalizedNumber,
      products: normalizedNumber === EMPTY_NUMBER ? [] : MOCK_PRODUCTS
    }
  },

  getClaimReasons: async (): Promise<ClaimReasonDto[]> => {
    await wait(MOCK_DELAY_MS)

    return MOCK_CLAIM_REASONS
  },

  submitClaim: async ({ items }: SubmitClaimCommand): Promise<ClaimReceiptDto> => {
    await wait(MOCK_DELAY_MS)

    const errors: Record<string, string[]> = {}
    items.forEach(({ product, affectedUnits }, index) => {
      if (affectedUnits > product.units) {
        errors[`items.${index}.affectedUnits`] = ['affectedUnits must not be greater than units']
      }
    })

    if (Object.keys(errors).length > 0) {
      throw createError({
        statusCode: 422,
        data: { errorCode: 'CLAIM_VALIDATION_ERROR', message: 'Validation failed', errors }
      })
    }

    return {
      trackingNumber: buildTrackingNumber()
    }
  }
}
