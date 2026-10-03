import type { ClaimReceiptDto } from '../infra/dto/ClaimReceiptDto'

export type ClaimReceipt = {
  trackingNumber: string
}

export const buildClaimReceipt = (dto: ClaimReceiptDto): ClaimReceipt => {
  return {
    trackingNumber: dto.trackingNumber
  }
}
