export type ProductDto = {
  id: string
  reference: string
  description: string | null
  shortDescription: string | null
  format: string | null
  formatTPV: string | null
  idProvince: number | null
  idIva: number | null
  createdAt: string
  updatedAt: string
}

export type ProductsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: ProductDto[]
}
