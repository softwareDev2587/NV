export type ClientDto = {
  id: string
  idClient: number
  name: string
  businessName: string
  cif: string
  phone: string | null
  postalCode: string
  countryName: string
  provinceName: string
  townName: string
  address: string
}

export type ClientsDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: ClientDto[]
}
