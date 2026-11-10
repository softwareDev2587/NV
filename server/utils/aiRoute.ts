import type { H3Event } from 'h3'
import type { ZodType } from 'zod'
import { RECOMMENDER_MODEL_TIMEOUT_MS } from '~/modules/recommender/domain/recommenderLimits'

// Valida el cuerpo; si no cumple el esquema responde 400 con `message` y sin el detalle de zod
export const parseBody = async <T>(
  event: H3Event,
  schema: ZodType<T>,
  message: string
): Promise<T> => {
  const parsed = schema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({ statusCode: 400, message })
  }
  return parsed.data
}

// Corta la llamada al modelo si tarda demasiado o si el cliente cierra la conexión
export const modelAbortSignal = (clientClosed: AbortSignal): AbortSignal =>
  AbortSignal.any([AbortSignal.timeout(RECOMMENDER_MODEL_TIMEOUT_MS), clientClosed])

/**
 * Fallo de la llamada al modelo. Una cancelación del cliente no es un fallo: responde 499 sin
 * registrarse. El resto se registra recortado (nunca la entrada ni el error del proveedor) y
 * responde 502 con `message`.
 */
export const handleModelError = (
  tag: string,
  error: unknown,
  clientClosed: AbortSignal,
  message: string
): never => {
  if (clientClosed.aborted) {
    throw createError({ statusCode: 499, message: 'Análisis cancelado' })
  }
  console.error(
    `[${tag}] fallo del modelo`,
    error instanceof Error ? `${error.name}: ${error.message.slice(0, 200)}` : ''
  )
  throw createError({ statusCode: 502, message })
}
