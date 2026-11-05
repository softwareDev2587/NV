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
    name: dto.name.trim(),
    reference: dto.reference.trim(),
    units: dto.units
  }
}

export const isAffectedUnitsValid = (affectedUnits: number | null, units: number): boolean =>
  typeof affectedUnits === 'number' &&
  Number.isFinite(affectedUnits) &&
  affectedUnits > 0 &&
  affectedUnits <= units
