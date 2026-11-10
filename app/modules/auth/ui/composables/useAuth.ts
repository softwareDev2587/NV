import { authRepository } from '~/modules/auth/infra'
import type { UserRole } from '~/modules/users/domain/UserRole'
import type { LoginCommand } from '~/modules/auth/infra/command'
import type { Error } from '~/modules/shared/infra/Error'
import type { FetchError } from 'ofetch'

export const useAuth = () => {
  const { loggedIn, user, clear, fetch: fetchSession } = useUserSession()
  const router = useRouter()
  const loading = ref(false)
  const login = async (credentials: LoginCommand) => {
    loading.value = true

    try {
      const userSession = await authRepository().login(credentials)

      await $fetch('/api/auth/session', {
        method: 'POST',
        body: userSession
      })

      await fetchSession()
      loading.value = false

      await router.push('/')
    } catch (err) {
      const { showError } = useErrorToast()
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    // Una tablet puede compartirse: la precarga de presupuesto no debe sobrevivir a la sesión
    useBudgetPreload().clear()
    await clear()
    await router.push('/login')
  }

  const hasRole = (roles: UserRole | UserRole[]) => {
    if (!user.value) return false
    const roleList = Array.isArray(roles) ? roles : [roles]
    return roleList.includes(user.value.role)
  }

  const isAdmin = computed(() => user.value?.role === 'admin')
  const isCommercial = computed(() => user.value?.role === 'commercial')

  return {
    loggedIn,
    user,
    loading,
    login,
    logout,
    hasRole,
    isAdmin,
    isCommercial
  }
}
