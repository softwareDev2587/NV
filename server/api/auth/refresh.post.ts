import { buildSession } from "~/modules/auth/domain"
import { SessionDto } from "~/modules/auth/infra"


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
    const refreshedToken = await $fetch<{ accessToken: string, refreshToken: string }>(`${config.public.apiBase}/user/auth/refresh-token`, {
      method: 'POST',
      body: { refreshToken: session.refreshToken }
    })

    await setUserSession(event, {
      ...session,
      accessToken: refreshedToken.accessToken,
      refreshToken: refreshedToken.refreshToken,
      loggedInAt: Date.now()
    })

    return {
      accessToken: refreshedToken.accessToken,
    }
  } catch (error: any) {
    await clearUserSession(event)

    throw createError({
      statusCode: 401,
      statusMessage: error?.data?.message || 'Unable to refresh session'
    })
  }
})
