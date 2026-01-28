import type { UserDto } from '../infra/dto/UsersDto'
import type { UserRole } from '~/modules/users/domain/UserRole'

export type User = {
  id: string
  fullName: string
  email: string
  name: string
  surname: string
  surname2: string | null
  avatar: string | null
  role: UserRole
  isActive: boolean
  phoneNumber: string | null
  lastInteraction: string
  loginAttempts: number
  createdAt: string
  identityDocument: {
    type: string | null
    number: string | null
  }
}

export const buildUser = (userDto: UserDto): User => {
  return {
    id: userDto.id,
    email: userDto.email,
    name: userDto.name,
    surname: userDto.surname,
    surname2: userDto.surname2,
    fullName: `${userDto.name} ${userDto.surname}${userDto.surname2 ? ` ${userDto.surname2}` : ''}`,
    avatar: userDto.avatar || null,
    role: userDto.role,
    isActive: userDto.status === 'active',
    phoneNumber: userDto.phoneNumber,
    lastInteraction: userDto.lastInteraction,
    loginAttempts: userDto.loginAttempts,
    createdAt: userDto.createdAt,
    identityDocument: {
      type: userDto.identityDocumentType,
      number: userDto.identityDocumentNumber
    }
  }
}
