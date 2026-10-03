export type DeliveryNoteProductDto = {
  id: string
  name: string
  reference: string
  units: number
}

export type DeliveryNoteDto = {
  deliveryNoteNumber: string
  products: DeliveryNoteProductDto[]
}
