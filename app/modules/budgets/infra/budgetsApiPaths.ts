export const BUDGETS_API_PATHS = Object.freeze({
  list: '/budgets',
  detail: (id: string) => '/budgets/' + id,
  catalog: '/budgets/catalog',
  categories: '/budgets/catalog/categories'
})
