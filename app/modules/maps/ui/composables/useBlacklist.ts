import type { BlacklistPlace } from '../../domain/BlacklistPlace'
import { blacklistRepository } from '../../infra/blacklistRepository'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useBlacklist = () => {
  const repository = blacklistRepository()
  const { isAdmin } = useAuth()
  const { showError } = useErrorToast()
  const toast = useToast()
  const { t } = useI18n()

  // State (COMP-01)
  const items = ref<BlacklistPlace[]>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)

  // Filters (COMP-03, COMP-04, COMP-05)
  const q = ref('')
  const typeFilter = ref('')
  const addressFilter = ref('')
  const orderFilter = ref<'ASC' | 'DESC'>('DESC')

  // Role-based fetch (COMP-02)
  const fetchBlacklist = async () => {
    loading.value = true
    try {
      const query = {
        page: page.value,
        limit: limit.value,
        name: q.value || undefined,
        type: typeFilter.value || undefined,
        address: addressFilter.value || undefined,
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
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
    } finally {
      loading.value = false
    }
  }

  // Debounced search by name (COMP-03) — 300ms, matching useUsers pattern
  let searchTimeout: NodeJS.Timeout
  watch(q, () => {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      page.value = 1
      fetchBlacklist()
    }, 300)
  })

  // Immediate filter watchers (COMP-04, COMP-05)
  watch([typeFilter, addressFilter, orderFilter], () => {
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
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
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
      const error = err as FetchError<Error>
      showError(error.data?.errorCode || '')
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
    typeFilter,
    addressFilter,
    orderFilter,
    fetchBlacklist,
    addToBlacklist,
    removeFromBlacklist
  }
}
