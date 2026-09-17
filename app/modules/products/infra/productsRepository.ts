import { buildProducts, type Products } from '../domain'
import type { ProductsDto } from './dto'
import type { ProductsQuery } from './queries'
import { PRODUCTS_API_PATHS } from './productsApiPaths'

export const productsRepository = () => {
  const { $api } = useNuxtApp()

  return {
    getProducts: async (query: ProductsQuery): Promise<Products> => {
      const response = await $api<ProductsDto>(PRODUCTS_API_PATHS.list, {
        method: 'GET',
        query
      })

      return buildProducts(response)
    }
  }
}
