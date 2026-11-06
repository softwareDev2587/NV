export type ProductsQuery = {
  page?: number
  limit?: number
  reference?: string
  description?: string
  shortDescription?: string
  format?: string
  formatTPV?: string
  // UUID de familia o PRODUCT_FAMILY_NONE; sin valor = todas
  familyId?: string
}
