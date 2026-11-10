import { AUTH_API_PATHS } from '~/modules/auth/infra/authApiPaths'

const REFRESH_ERROR = 'Unable to refresh session'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const session = await getUserSession(event)
  const refreshToken = session.secure?.refreshToken

  if (!refreshToken) {
    await clearUserSession(event)
    throw createError({ statusCode: 401, message: REFRESH_ERROR })
  }

  try {
    const refreshedToken = await $fetch<{ accessToken: string; refreshToken: string }>(
      `${config.public.apiBase.replace(/\/+$/, '')}${AUTH_API_PATHS.refreshToken}`,
      {
        method: 'POST',
        body: { refreshToken }
      }
    )

    await setUserSession(event, {
      tokens: { accessToken: refreshedToken.accessToken },
      secure: { refreshToken: refreshedToken.refreshToken },
      loggedInAt: Date.now()
    })

    return {
      accessToken: refreshedToken.accessToken
    }
  } catch {
    // Nunca se reenvía el mensaje del backend
    await clearUserSession(event)
    throw createError({ statusCode: 401, message: REFRESH_ERROR })
  }
})
