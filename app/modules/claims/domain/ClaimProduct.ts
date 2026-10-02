import type { DeliveryNoteProductDto } from '../infra/dto/DeliveryNoteDto'

export type ClaimProduct = {
  id: string
  name: string
  reference: string
  units: number
}

export const buildClaimProduct = (dto: DeliveryNoteProductDto): ClaimProduct => {
  return {
    id: dto.id,
    name: dto.name,
    reference: dto.reference,
    units: dto.units
  }
}
