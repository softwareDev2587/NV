import { watchDebounced } from '@vueuse/core'

const FILTERS_DEBOUNCE_MS = 300

type PaginatedListOptions = {
  page: Ref<number>
  limit: Ref<number>
  // Lo que se observa con debounce: un reactive, un ref o una lista de refs
  filters: Parameters<typeof watchDebounced>[0]
  fetch: () => unknown
}

// Paginación de las tablas: cambiar de página, de registros por página o filtrar recarga.
// Cambiar los registros por página o filtrar vuelve a la página 1.
export const usePaginatedList = ({ page, limit, filters, fetch }: PaginatedListOptions) => {
  const changePage = (newPage: number) => {
    page.value = newPage
    fetch()
  }

  const changeLimit = (newLimit: number) => {
    limit.value = newLimit
    page.value = 1
    fetch()
  }

  watchDebounced(
    filters,
    () => {
      page.value = 1
      fetch()
    },
    { debounce: FILTERS_DEBOUNCE_MS, deep: true }
  )

  return {
    changePage,
    changeLimit
  }
}
