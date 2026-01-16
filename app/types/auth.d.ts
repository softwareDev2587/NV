import type { Session } from '~/modules/auth/domain/Session'
import type { User as AppUser } from '~/modules/auth/domain/User'

declare module '#auth-utils' {
  interface User extends AppUser { }

  interface UserSession extends Omit<Session, 'user'> {
    loggedInAt: number
  }
}

export { }
