import { authRepository } from "~/modules/auth/infra"
import type { LoginCommand, RecoverPasswordCommand } from "~/modules/auth/infra/command"
import type { Error } from "~/modules/shared/infra/Error"
import type { FetchError } from "ofetch"

export const useAuth = () => {
  const { loggedIn, user, clear, fetch: fetchSession } = useUserSession()
  const router = useRouter()
  const { t } = useI18n()
  const loading = ref(false)
  const { showError } = useErrorToast()
  const toast = useToast()

  const login = async (credentials: LoginCommand) => {
    loading.value = true

    try {
      const userSession = await authRepository().login(credentials)

      await $fetch('/api/auth/session', {
        method: 'POST',
        body: userSession
      })

      await fetchSession()

      await router.push('/')

    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    await clear()
    await router.push('/login')
  }

  const recoverPassword = async (credentials: RecoverPasswordCommand) => {
    loading.value = true
    try {
      await authRepository().recoverPassword(credentials)
      toast.add({
        title: t('components.recoverPasswordForm.successTitle'),
        description: t('components.recoverPasswordForm.successMessage'),
        color: 'success'
      })
      await router.push('/login')
    } catch (err) {
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  return {
    loggedIn,
    user,
    loading,
    login,
    recoverPassword,
    logout,
  }
}
