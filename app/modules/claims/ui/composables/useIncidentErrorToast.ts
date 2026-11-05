import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useIncidentErrorToast = () => {
  const { showError } = useErrorToast()
  const { te } = useI18n()

  const showIncidentError = (err: unknown) => {
    const errorCode = (err as FetchError<Error>).data?.errorCode

    if (!errorCode) {
      showError('claims.incidents.errors.generic')
      return
    }

    const specificKey = `claims.incidents.errors.${errorCode}`
    showError(te(specificKey) ? specificKey : errorCode)
  }

  return {
    showIncidentError
  }
}
