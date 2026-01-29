import type { UserRole } from "../../domain"

export type UsersUpdateUserCommand = {
    name: string
    surname: string
    surname2?: string | null
    role: UserRole
    avatar?: File | null
    phoneNumber?: string | null
    status: 'active' | 'inactive'
}
