import type { UserRole } from '~/modules/users/domain/UserRole'
import type { LoginCommand } from '~/modules/auth/infra/command'
import type { Error } from '~/modules/shared/infra/Error'
import type { FetchError } from 'ofetch'

export const useAuth = () => {
  const { loggedIn, user, fetch: fetchSession } = useUserSession()
  const router = useRouter()
  const loading = ref(false)
  const { showError } = useErrorToast()

  const login = async (credentials: LoginCommand) => {
    loading.value = true

    try {
      // La sesión la crea el servidor tras validar las credenciales con el backend
      await $fetch('/api/auth/login', {
        method: 'POST',
        body: credentials
      })

      await fetchSession()
      loading.value = false

      await router.push('/')
    } catch (err) {
      // /api/auth/login responde con el errorCode del backend en `data`
      const error = err as FetchError<{ data?: Pick<Error, 'errorCode'> }>
      showError(error.data?.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    // Una tablet puede compartirse: la precarga de presupuesto no debe sobrevivir a la sesión
    useBudgetPreload().clear()
    // Revoca los tokens en el backend y borra la sesión; responde siempre con éxito
    await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    await fetchSession()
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
