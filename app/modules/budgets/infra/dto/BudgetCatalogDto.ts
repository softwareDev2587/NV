export type BudgetCatalogPricesDto = {
  rate: number
  max: number
  min: number
  mode: number
}

export type BudgetCatalogProductDto = {
  id: string
  reference: string
  description: string
  // Cantidad de venta: '1Kg', 'tarro 350g'
  format: string | null
  // Empaquetado de línea: 'pieza aprox. 7kg', 'garrafa 5L'
  packaging: string | null
  categoryId: string
  isPromotion: boolean
  // El backend lo envía, pero el frontend lo ignora (SPEC 09)
  stock: number
  // % de descuento ERP por defecto
  erpDiscount: number
  prices: BudgetCatalogPricesDto
}

export type BudgetCatalogDto = {
  pagination: {
    total: number
    page: number
    limit: number
  }
  items: BudgetCatalogProductDto[]
}
