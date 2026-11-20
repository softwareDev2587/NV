export type BudgetCatalogQuery = {
  page?: number
  limit?: number
  description?: string
  categoryId?: string
  // Solo con cliente del listado: añade sus precios especiales y su promoción predeterminada
  clientId?: string
}
