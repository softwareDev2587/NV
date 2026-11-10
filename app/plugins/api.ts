export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const router = useRouter()

  const { session, clear, fetch: fetchSession } = useUserSession()

  let refreshPromise: Promise<string | null> | null = null

  const shouldSkipRefresh = (request: RequestInfo | URL) => {
    const url = request.toString()
    return url.includes('/auth/login') || url.includes('/auth/refresh')
  }

  const baseApi = $fetch.create({
    baseURL: config.public.apiBase,
    async onRequest({ options }) {
      if (session.value?.tokens?.accessToken) {
        const headers = new Headers(options.headers)
        headers.set('Authorization', `Bearer ${session.value.tokens.accessToken}`)
        options.headers = headers
      }
    }
  })

  // Una sola renovación en curso a la vez; también la usan las rutas de Nitro (SPEC 19)
  const refreshAccessToken = async () => {
    if (refreshPromise) {
      return refreshPromise
    }

    refreshPromise = (async () => {
      try {
        const refreshedToken = await $fetch<{ accessToken: string } | null>('/api/auth/refresh', {
          method: 'POST'
        })

        await fetchSession()

        return refreshedToken?.accessToken || null
      } catch {
        return null
      } finally {
        refreshPromise = null
      }
    })()

    return refreshPromise
  }

  const handleSessionExpired = async () => {
    await clear()

    if (import.meta.client) {
      await router.push('/login')
    }
  }

  const api = async <T = unknown>(
    request: RequestInfo,
    options: Record<string, unknown> = {}
  ): Promise<T> => {
    const { _retry, ...rest } = options

    try {
      return (await baseApi<T>(request as unknown as RequestInfo, rest)) as T
    } catch (error) {
      const status = (error as { response?: { status: number } })?.response?.status

      if (status === 401 && !(_retry as boolean) && !shouldSkipRefresh(request)) {
        const newToken = await refreshAccessToken()

        if (newToken) {
          const headers = new Headers((rest.headers as HeadersInit) || {})
          headers.set('Authorization', `Bearer ${newToken}`)

          return (await baseApi<T>(request as unknown as RequestInfo, {
            ...rest,
            headers
          })) as T
        }

        await handleSessionExpired()
      }

      throw error
    }
  }

  return {
    provide: {
      api,
      refreshAccessToken
    }
  }
})
