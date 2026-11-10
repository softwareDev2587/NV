import type { BlacklistPlace } from '../../domain'
import { blacklistRepository } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

export const useBlacklist = () => {
  const repository = blacklistRepository()
  const { isAdmin } = useAuth()
  const { showError } = useErrorToast()

  // State (COMP-01)
  const items = ref<BlacklistPlace[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)

  // Filters (COMP-03, COMP-04)
  const q = ref('')
  const orderFilter = ref<'ASC' | 'DESC'>('DESC')

  // Role-based fetch (COMP-02)
  const fetchBlacklist = async () => {
    loading.value = true
    try {
      const query = {
        page: page.value,
        limit: limit.value,
        name: q.value || undefined,
        order: orderFilter.value,
        orderBy: 'rating'
      }

      const response = isAdmin.value
        ? await repository.getGlobalBlacklist(query)
        : await repository.getBlacklist(query)

      items.value = response.items
      total.value = response.pagination.total
      page.value = response.pagination.page
      limit.value = response.pagination.limit
    } catch (err) {
      showError(getErrorCode(err))
    } finally {
      loading.value = false
    }
  }

  // Debounced search by name (COMP-03)
  const { changePage, changeLimit } = usePaginatedList({
    page,
    limit,
    filters: q,
    fetch: fetchBlacklist
  })

  // Immediate filter watcher (COMP-04)
  watch(orderFilter, () => {
    page.value = 1
    fetchBlacklist()
  })

  // Mutation methods (COMP-06)
  const addToBlacklist = async (placeId: string) => {
    loading.value = true
    try {
      if (isAdmin.value) {
        await repository.assignToGlobalBlacklist(placeId, true)
      } else {
        await repository.assignToBlacklist(placeId, true)
      }
      return true
    } catch (err) {
      showError(getErrorCode(err))
      return false
    } finally {
      loading.value = false
    }
  }

  const removeFromBlacklist = async (placeId: string) => {
    loading.value = true
    try {
      if (isAdmin.value) {
        await repository.assignToGlobalBlacklist(placeId, false)
      } else {
        await repository.assignToBlacklist(placeId, false)
      }
      await fetchBlacklist()
      return true
    } catch (err) {
      showError(getErrorCode(err))
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    items,
    total,
    page,
    limit,
    loading,
    q,
    orderFilter,
    fetchBlacklist,
    addToBlacklist,
    removeFromBlacklist,
    changePage,
    changeLimit
  }
}
