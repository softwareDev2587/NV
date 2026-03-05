export interface PlaceMatchDto {
  clientId: string | null
  idClient: number | null
  clientName: string | null
  score: number
  status: 'AUTO_MATCH' | 'POSSIBLE_MATCH' | 'NO_MATCH'
  reasons: string[]
}
