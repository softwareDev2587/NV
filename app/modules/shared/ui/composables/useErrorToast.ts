export const useErrorToast = () => {
  const toast = useToast()
  // $i18n y no useI18n: también vale fuera de setup (p. ej. useAuth dentro del middleware role)
  const { t } = useNuxtApp().$i18n

  const showError = (errorMessage: string, params?: Record<string, unknown>) => {
    toast.add({
      title: t('common.error'),
      description: params ? t(errorMessage, params) : t(errorMessage),
      closeIcon: true,
      color: 'error'
    })
  }

  return {
    showError
  }
}
