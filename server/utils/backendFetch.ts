import type { H3Event } from 'h3'
import type { NitroFetchOptions, NitroFetchRequest } from 'nitropack'

type BackendFetchOptions = NitroFetchOptions<NitroFetchRequest> & {
  // Mensaje del 502 cuando el backend falla por otro motivo
  errorMessage?: string
}

const DEFAULT_ERROR_MESSAGE = 'No se ha podido consultar el catálogo'

const AUTH_MESSAGES: Record<number, string> = {
  401: 'La sesión no es válida o ha caducado',
  403: 'No tienes permisos para usar esta función'
}

/**
 * Llama al backend con el token de la sesión. El backend valida el token y el rol,
 * así que un 401/403 se propaga con un mensaje fijo y nunca se reenvía su error.
 */
export const backendFetch = async <T>(
  event: H3Event,
  path: string,
  { errorMessage = DEFAULT_ERROR_MESSAGE, ...options }: BackendFetchOptions = {}
): Promise<T> => {
  const session = await requireUserSession(event)

  try {
    return (await $fetch<T>(backendUrl(path), {
      ...options,
      headers: {
        ...(options.headers as Record<string, string> | undefined),
        Authorization: `Bearer ${session.tokens?.accessToken}`
      }
    } as NitroFetchOptions<NitroFetchRequest>)) as T
  } catch (error) {
    const status =
      (error as { statusCode?: number; response?: { status?: number } })?.response?.status ??
      (error as { statusCode?: number })?.statusCode

    if (status === 401 || status === 403) {
      throw createError({ statusCode: status, message: AUTH_MESSAGES[status] })
    }

    throw createError({ statusCode: 502, message: errorMessage })
  }
}
