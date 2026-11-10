// Ruta interna a propósito: la alcanza server/api/auth/login (ver auth/domain/User.ts)
import type { UserRoleDto } from '~/modules/users/infra/dto'
export type UserDto = {
  id: string
  email: string
  name: string
  surname: string
  surname2: string | null
  avatar: string | null
  role: UserRoleDto
  identityDocument: {
    type: string
    number: string
  } | null
}
