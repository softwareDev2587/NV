import type { IncidentPhotoDto } from '../infra/dto/IncidentDetailDto'

export type IncidentPhoto = {
  id: string
  url: string
  filename: string
  sizeBytes: number
}

export const buildIncidentPhoto = (dto: IncidentPhotoDto): IncidentPhoto => {
  return {
    id: dto.id,
    url: dto.url,
    filename: dto.filename,
    sizeBytes: dto.sizeBytes
  }
}
