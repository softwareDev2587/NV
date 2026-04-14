export type ClientDto = {
  id: string
  idClient: number
  name: string
  businessName: string
  billing: number | null
  cif: string
  phone: string | null
  postalCode: string
  countryName: string
  provinceName: string
  townName: string
  address: string
  type: string | null
}

export type ClientsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: ClientDto[]
}
