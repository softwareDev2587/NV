import type { Products } from '../../domain'
import { productsRepository, type ProductsQuery } from '../../infra'
import { getErrorCode } from '~/modules/shared/utils/errors'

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
      showError(getErrorCode(err))
    } finally {
      loading.value = false
    }
  }

  const { changePage, changeLimit } = usePaginatedList({
    page,
    limit,
    filters: filters,
    fetch: fetchProducts
  })

  return {
    products,
    total,
    page,
    limit,
    loading,
    filters,
    fetchProducts,
    changePage,
    changeLimit
  }
}
