import type { UserDto } from '../infra'
// Ruta interna a propósito: server/api/auth/login importa este archivo y el index.ts de users
// arrastraría usersRepository (useNuxtApp) a Nitro. Ver «Dependencias entre módulos» en AGENTS.md
import { buildUserRole, type UserRole } from '~/modules/users/domain/UserRole'

export type User = {
  id: string
  fullName: string
  email: string
  name: string
  surname: string
  surname2: string | null
  avatar: string | null
  role: UserRole
  identityDocument: {
    type: string
    number: string
  } | null
}

export const buildUser = (userDto: UserDto): User => {
  return {
    id: userDto.id,
    email: userDto.email,
    name: userDto.name,
    surname: userDto.surname,
    surname2: userDto.surname2,
    fullName: `${userDto.name} ${userDto.surname}${userDto.surname2 ? ` ${userDto.surname2}` : ''}`,
    avatar: userDto.avatar ?? null,
    role: buildUserRole(userDto.role),
    identityDocument: userDto.identityDocument
      ? {
          type: userDto.identityDocument.type,
          number: userDto.identityDocument.number
        }
      : null
  }
}
