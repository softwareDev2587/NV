import { AUTH_API_PATHS } from '~/modules/auth/infra/authApiPaths'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const session = await getUserSession(event)

  if (!session?.refreshToken) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Missing refresh token'
    })
  }

  try {
    const refreshedToken = await $fetch<{ accessToken: string; refreshToken: string }>(
      `${config.public.apiBase}${AUTH_API_PATHS.refreshToken}`,
      {
        method: 'POST',
        body: { refreshToken: session.refreshToken }
      }
    )

    await setUserSession(event, {
      ...session,
      accessToken: refreshedToken.accessToken,
      refreshToken: refreshedToken.refreshToken,
      loggedInAt: Date.now()
    })

    return {
      accessToken: refreshedToken.accessToken
    }
  } catch (error: unknown) {
    await clearUserSession(event)

    throw createError({
      statusCode: 401,
      statusMessage:
        (error as { data?: { message?: string } })?.data?.message || 'Unable to refresh session'
    })
  }
})
