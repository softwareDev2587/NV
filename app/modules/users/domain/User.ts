import type { UserDto } from '../infra/dto/UserDto'

export type User = {
    id: string
    fullName: string
    email: string
    name: string
    surname: string
    surname2: string | null
    avatar: string | null
    role: string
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
        identityDocument: {
            type: userDto.identityDocumentType,
            number: userDto.identityDocumentNumber
        }
    }
}
