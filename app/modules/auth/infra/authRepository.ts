import type { LoginCommand, RecoverPasswordCommand, SessionDto } from "."
import { buildSession } from "../domain"
import { AUTH_API_PATHS } from "./authApiPaths"


export const authRepository = () => {
  const { $api } = useNuxtApp()

  return {
    login: async (credentials: LoginCommand) => {
      const response = await $api<SessionDto>(AUTH_API_PATHS.login, {
        method: 'POST',
        body: credentials,
      })
      return buildSession(response)
    },
    recoverPassword: async (credentials: RecoverPasswordCommand) => {
      await $api(AUTH_API_PATHS.recoverPassword, {
        method: 'POST',
        body: credentials,
      })
    }
  }
}