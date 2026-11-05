export const useErrorToast = () => {
  const toast = useToast()
  const { t } = useI18n()

  const showError = (errorMessage: string, params?: Record<string, unknown>) => {
    toast.add({
      title: 'Error',
      description: params ? t(errorMessage, params) : t(errorMessage),
      closeIcon: true,
      color: 'error'
    })
  }

  return {
    showError
  }
}
