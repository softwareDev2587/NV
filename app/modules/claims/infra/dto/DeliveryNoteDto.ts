export type DeliveryNoteProductDto = {
  id: string // UUID
  name: string
  reference: string
  units: number // admite decimales
}

export type DeliveryNoteDto = {
  deliveryNoteSeries: string // normalizada
  deliveryNoteNumber: string // normalizado, sin ceros a la izquierda
  products: DeliveryNoteProductDto[]
}
