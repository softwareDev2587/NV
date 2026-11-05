import type { IncidentCommentDto } from '../infra/dto/IncidentDetailDto'

export type IncidentComment = {
  id: string
  text: string
  createdAt: string
  updatedAt: string | null
  edited: boolean
  author: {
    id: string
    name: string
  }
}

export const buildIncidentComment = (dto: IncidentCommentDto): IncidentComment => {
  return {
    id: dto.id,
    text: dto.text.trim(),
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    edited: dto.updatedAt !== null,
    author: {
      id: dto.author.id,
      name: dto.author.name
    }
  }
}
