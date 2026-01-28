export type UserDto = {
  id: string
  email: string
  name: string
  surname: string
  surname2: string | null
  avatar: string
  identityDocumentNumber: string | null
  identityDocumentType: string | null
  status: 'active' | 'inactive' | 'blocked'
  loginAttempts: number
  role: 'admin' | 'commercial' | 'read_only' | 'coordinator'
  phoneNumber: string | null
  lastInteraction: string
  createdAt: string
  updatedAt: string
}


export type UsersDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  totalByRole: {
    all: number
    active: number
    admin: number
    commercial: number
    coordinator: number
    read_only: number
  }
  items: UserDto[]
}
