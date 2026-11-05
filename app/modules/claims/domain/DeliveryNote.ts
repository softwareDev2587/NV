import type { DeliveryNoteDto } from '../infra/dto/DeliveryNoteDto'
import { buildClaimProduct, type ClaimProduct } from './ClaimProduct'

export type DeliveryNote = {
  series: string
  number: string
  products: ClaimProduct[]
}

export const buildDeliveryNote = (dto: DeliveryNoteDto): DeliveryNote => {
  return {
    series: dto.deliveryNoteSeries,
    number: dto.deliveryNoteNumber,
    products: dto.products.map((product) => buildClaimProduct(product))
  }
}
