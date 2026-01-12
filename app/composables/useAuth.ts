import type { AuthResponse, LoginRequest } from '~/types/auth'

export const useAuth = () => {
  const { $api } = useNuxtApp()
  const router = useRouter()

  const { loggedIn, user, clear, fetch: fetchSession } = useUserSession()

  const login = async (credentials: LoginRequest) => {
    try {
      const response = await $api<AuthResponse>('/auth/login', {
        method: 'POST',
        body: credentials
      })
      await $fetch('/api/auth/session', {
        method: 'POST',
        body: {
          user: response.user,
          accessToken: response.accessToken,
          refreshToken: response.refreshToken
        }
      })

      await fetchSession()

      await router.push('/')

      return response
    } catch (error: any) {
      throw error
    }
  }

  const logout = async () => {
    try {
      await $api('/auth/logout', {
        method: 'POST'
      }).catch(() => {})

      await clear()

      await router.push('/login')
    } catch (error: any) {
      throw error
    }
  }

  return {
    loggedIn,
    user,
    login,
    logout
  }
}
