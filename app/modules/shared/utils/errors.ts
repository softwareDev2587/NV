type ErrorLike = {
  statusCode?: number
  response?: { status?: number }
  data?: { errorCode?: string }
}

// errorCode que devuelve el backend en el cuerpo del error, o '' si no hay
export const getErrorCode = (err: unknown): string =>
  (err as ErrorLike | undefined)?.data?.errorCode || ''

export const getErrorStatus = (err: unknown): number | undefined => {
  const error = err as ErrorLike | undefined
  return error?.statusCode ?? error?.response?.status
}

// Clave i18n del módulo para el errorCode si existe; si no, el propio código
export const resolveErrorKey = (
  code: string,
  namespace: string,
  te: (key: string) => boolean
): string => {
  const key = `${namespace}.${code}`
  return te(key) ? key : code
}
