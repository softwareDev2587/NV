export type BudgetSaleModeDto = 'K' | 'C' | 'U'
export type BudgetPriceUnitDto = 'kg' | 'unit'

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
  // Siempre null por ahora; el frontend lo ignora
  packaging: string | null
  categoryId: string | null
  isPromotion: boolean
  // El backend lo envía, pero el frontend lo ignora (SPEC 09)
  stock: number
  // % de IVA del producto (0, 4, 5, 10, 21)
  vatRate: number
  // % de descuento ERP por defecto
  erpDiscount: number
  // Unidad a la que se refieren los precios: por kg o por unidad
  priceUnit: BudgetPriceUnitDto
  // Modos en los que se puede vender; el primero es el de por defecto
  saleModes: BudgetSaleModeDto[]
  // Modo con el que se añade la línea
  defaultSaleMode: BudgetSaleModeDto
  // Unidades por caja de la ficha; null si no se conoce (no se ofrece el modo C)
  unitsPerBox: number | null
  // Kilos por unidad de la ficha; null si no se conoce (solo en C y U)
  kgPerUnit: number | null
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

export type BudgetCategoryDto = {
  id: string
  name: string
}
