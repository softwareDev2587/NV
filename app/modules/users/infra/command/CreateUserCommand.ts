import type { UserRoleDto } from "../dto"

export type CreateUserCommand = {
  id: string
  email: string
  password: string
  name: string
  surname: string
  surname2?: string | null
  role: UserRoleDto
  status: 'active' | 'inactive'
  avatar?: File | null
  phoneNumber?: string | null
}
