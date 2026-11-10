// URL absoluta de un endpoint del backend, sin barras duplicadas
export const backendUrl = (path: string) =>
  `${useRuntimeConfig().public.apiBase.replace(/\/+$/, '')}${path}`
