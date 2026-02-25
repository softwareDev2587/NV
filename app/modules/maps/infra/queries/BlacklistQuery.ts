export type BlacklistQuery = {
  page?: number
  limit?: number
  name?: string
  type?: string
  address?: string
  order?: 'ASC' | 'DESC'
  orderBy?: string
}
