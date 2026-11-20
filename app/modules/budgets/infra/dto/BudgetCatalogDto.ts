export type BudgetSaleModeDto = 'K' | 'C' | 'U'
export type BudgetPriceUnitDto = 'kg' | 'unit'

export type BudgetCatalogPricesDto = {
  rate: number
  max: number
  min: number
  mode: number
}

export type BudgetPromotionTierDto = {
  // 'boxes' cuenta cajas (unidades ÷ unitsPerBox, en cualquier modo); 'units' cuenta unidades
  measure: 'boxes' | 'units'
  from: number
  // null = sin máximo
  to: number | null
  discountAmount: number
  discountPercent: number
  // Tarifa con el descuento del tramo, ya calculada
  price: number
}

export type BudgetPromotionDto = {
  id: string
  code: string
  description: string
  validFrom: string // 'YYYY-MM-DD'
  validTo: string // 'YYYY-MM-DD'
  tiers: BudgetPromotionTierDto[]
}

export type BudgetSpecialPriceDto = {
  // Precio pactado; null = el precio especial es un descuento sobre prices.rate
  price: number | null
  // % (0–100) y € que se descuentan del precio pactado o de la tarifa
  discountPercent: number
  discountAmount: number
  // price (o prices.rate) × (1 − discountPercent) − discountAmount, ya calculado
  finalPrice: number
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
  // Marca de novedad del ERP
  isNew: boolean
  // Tiene una promoción vigente hoy para el cliente (false con precio especial)
  isPromotion: boolean
  // El backend lo envía, pero el frontend lo ignora (SPEC 09)
  stock: number
  // % de IVA del producto (0, 4, 5, 10, 21)
  vatRate: number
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
  // Solo con clientId: precio especial del cliente vigente hoy
  specialPrice: BudgetSpecialPriceDto | null
  // Solo con clientId: promoción que el cliente tiene siempre
  defaultPromotionId: string | null
  // Promociones vigentes hoy con sus tramos; vacío con precio especial
  promotions: BudgetPromotionDto[]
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
