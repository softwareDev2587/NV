interface RefreshResponse {
  user?: {
    id: string
    email: string
    name: string
    [key: string]: unknown
  }
  accessToken: string
  refreshToken?: string
}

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
    // Call external backend to refresh the token
    const refreshed = await $fetch<RefreshResponse>(`${config.public.apiBase}/auth/refresh`, {
      method: 'POST',
      body: { refreshToken: session.refreshToken }
    })

    // Use backend user if returned, otherwise keep the existing one
    const user = refreshed.user ?? session.user

    await setUserSession(event, {
      ...session,
      user,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken ?? session.refreshToken,
      loggedInAt: Date.now()
    })

    return {
      user,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken ?? session.refreshToken
    }
  } catch (error: any) {
    await clearUserSession(event)

    throw createError({
      statusCode: 401,
      statusMessage: error?.data?.message || 'Unable to refresh session'
    })
  }
})
