import type { Products } from '../../domain'
import { productsRepository, type ProductsQuery } from '../../infra'
import type { FetchError } from 'ofetch'
import type { Error } from '~/modules/shared/infra/Error'

export const useProducts = () => {
  const { showError } = useErrorToast()
  const repository = productsRepository()
  const products = ref<Products['products']>([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const loading = ref(false)

  const filters = reactive({
    reference: '',
    description: '',
    shortDescription: '',
    format: '',
    formatTPV: ''
  })

  const buildQuery = (): ProductsQuery => {
    const query: ProductsQuery = {
      page: page.value,
      limit: limit.value
    }

    for (const [key, value] of Object.entries(filters)) {
      const normalizedValue = value.trim()
      if (normalizedValue) {
        query[key as keyof typeof filters] = normalizedValue
      }
    }

    return query
  }

  const fetchProducts = async () => {
    loading.value = true
    try {
      const response = await repository.getProducts(buildQuery())

      products.value = response.products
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

  let searchTimeout: ReturnType<typeof setTimeout> | undefined
  watch(filters, () => {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
      page.value = 1
      fetchProducts()
    }, 300)
  })

  onUnmounted(() => clearTimeout(searchTimeout))

  return {
    products,
    total,
    page,
    limit,
    loading,
    filters,
    fetchProducts
  }
}
