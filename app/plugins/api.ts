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
      if (session.value?.accessToken) {
        const headers = new Headers(options.headers)
        headers.set('Authorization', `Bearer ${session.value.accessToken}`)
        options.headers = headers
      }
    }
  })

  const refreshAccessToken = async () => {
    if (refreshPromise) {
      return refreshPromise
    }

    refreshPromise = (async () => {
      try {
        const refreshed = await $fetch<{ accessToken: string } | null>('/api/auth/refresh', {
          method: 'POST'
        })

        // Sync session on the client after server-side refresh
        await fetchSession()

        return refreshed?.accessToken || null
      } catch (_error) {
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

  const api = async <T = any>(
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

          return baseApi<T>(request as unknown as RequestInfo, {
            ...rest,
            headers,
            _retry: true
          })
        }

        await handleSessionExpired()
      }

      throw error
    }
  }

  return {
    provide: {
      api
    }
  }
})
