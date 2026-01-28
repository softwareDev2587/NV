import type { UseFetchOptions } from 'nuxt/app'

export const useApi = <T>(url: string | (() => string), options?: UseFetchOptions<T>) => {
  const config = useRuntimeConfig()
  const { $api } = useNuxtApp()

  return useFetch<T>(url, {
    baseURL: config.public.apiBase,
    $fetch: $api,
    ...options
  })
}
