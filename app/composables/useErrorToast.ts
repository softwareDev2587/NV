export const useErrorToast = () => {
  const toast = useToast()
  const { t } = useI18n()

  const showError = (errorMessage: string) => {
    toast.add({
      title: 'Error',
      description: t(errorMessage),
      closeIcon: true,
      color: 'error',

    })
  }

  return {
    showError
  }
}