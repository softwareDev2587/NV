import type { H3Event } from 'h3'

/**
 * Señal que se activa cuando el cliente cierra la conexión antes de recibir la respuesta
 * (p. ej. «Cancelar» o salir de la página), para no seguir esperando al modelo.
 */
export const getRequestAbortSignal = (event: H3Event): AbortSignal => {
  const controller = new AbortController()
  const { res } = event.node
  res.once('close', () => {
    if (!res.writableEnded) controller.abort()
  })
  return controller.signal
}
