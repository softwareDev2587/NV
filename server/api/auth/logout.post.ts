import { AUTH_API_PATHS } from '~/modules/auth/infra/authApiPaths'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await getUserSession(event)
  const accessToken = session.tokens?.accessToken

  if (accessToken) {
    try {
      await $fetch(`${config.public.apiBase.replace(/\/+$/, '')}${AUTH_API_PATHS.logout}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: { refreshToken: session.secure?.refreshToken },
        timeout: 5000
      })
    } catch {
      // El usuario debe poder salir aunque el backend falle o no responda
    }
  }

  await clearUserSession(event)

  return { success: true }
})
