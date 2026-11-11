import type { User as AppUser } from '~/modules/auth/domain/User'

declare module '#auth-utils' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface User extends AppUser {}

  interface UserSession {
    // Visible en el cliente: el plugin api.ts lo envía como Bearer
    tokens: { accessToken: string }
    loggedInAt: number
  }

  interface SecureSessionData {
    // Solo en el servidor: nunca llega a /api/_auth/session
    refreshToken: string
  }
}

export {}
