export type UserDto = {
    id: string
    email: string
    name: string
    surname: string
    surname2: string | null
    avatar: string
    identityDocumentNumber: string | null
    identityDocumentType: string | null
    status: 'active' | 'inactive' // assuming possible values
    loginAttempts: number
    role: 'admin' // assuming possible values, or string
    createdAt: string
    updatedAt: string
}

export type UsersListResponseDto = {
    pagination: {
        total: number
        page: number
        limit: number
    }
    items: UserDto[]
}
