import type { LoginCommand } from './command'
import { AUTH_API_PATHS } from './authApiPaths'

// Habla con las rutas de server/api/auth, no con el backend: por eso usa $fetch y no $api.
// No devuelve nada: la sesión la lee useUserSession tras cada llamada
export const authRepository = () => {
  return {
    login: async (command: LoginCommand): Promise<void> => {
      await $fetch(AUTH_API_PATHS.sessionLogin, {
        method: 'POST',
        body: command
      })
    },

    logout: async (): Promise<void> => {
      await $fetch(AUTH_API_PATHS.sessionLogout, { method: 'POST' })
    }
  }
}
