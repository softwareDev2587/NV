import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export type InfinitePage<T> = {
  items: T[]
  total: number
}

// Acumula páginas para listados con scroll infinito.
// Las respuestas de peticiones anteriores a un reset se descartan.
export const useInfinitePagination = <T>(
  fetchPage: (page: number, limit: number) => Promise<InfinitePage<T>>,
  limit: number
) => {
  const { showError } = useErrorToast()
  const items = ref<T[]>([]) as Ref<T[]>
  const total = ref(0)
  const page = ref(0)
  const loading = ref(false)
  let lastRequestId = 0

  const hasMore = computed(() => items.value.length < total.value)

  const load = async (nextPage: number) => {
    const requestId = ++lastRequestId
    loading.value = true
    try {
      const response = await fetchPage(nextPage, limit)
      if (requestId !== lastRequestId) return

      items.value = nextPage === 1 ? response.items : [...items.value, ...response.items]
      total.value = response.total
      page.value = nextPage
    } catch (err) {
      if (requestId !== lastRequestId) return
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      if (requestId === lastRequestId) loading.value = false
    }
  }

  const reset = () => load(1)

  const loadMore = async () => {
    if (loading.value || !hasMore.value) return
    await load(page.value + 1)
  }

  return {
    items,
    total,
    page,
    loading,
    hasMore,
    reset,
    loadMore
  }
}
