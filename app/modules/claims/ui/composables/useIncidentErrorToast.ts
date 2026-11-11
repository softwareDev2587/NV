import { getErrorCode, resolveErrorKey } from '~/modules/shared/utils/errors'

export const useIncidentErrorToast = () => {
  const { showError } = useErrorToast()
  const { te } = useI18n()

  const showIncidentError = (err: unknown) => {
    const errorCode = getErrorCode(err)

    if (!errorCode) {
      showError('claims.incidents.errors.generic')
      return
    }

    showError(resolveErrorKey(errorCode, 'claims.incidents.errors', te))
  }

  return {
    showIncidentError
  }
}
