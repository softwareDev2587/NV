// TODO: eliminar este mock (y la flag runtimeConfig.public.useBudgetMocks) cuando el backend
// exponga GET /budgets/catalog y GET /budgets/catalog/categories.
import type { BudgetCatalogDto, BudgetCatalogProductDto, BudgetCategoryDto } from '../dto'
import type { BudgetCatalogQuery } from '../queries'

const MOCK_DELAY_MS = 600

const CATEGORIES: BudgetCategoryDto[] = [
  { id: 'oils', name: 'Aceites' },
  { id: 'cured-meats', name: 'Embutidos' },
  { id: 'cheeses', name: 'Quesos' },
  { id: 'preserves', name: 'Conservas' },
  { id: 'wines', name: 'Vinos' },
  { id: 'sweets', name: 'Dulces' },
  { id: 'nuts', name: 'Frutos Secos' },
  { id: 'condiments', name: 'Condimentos' }
]

// [descripción, formato/empaquetado, categoría, promo, stock, ERP %, tarifa, máx, mín, moda]
export type SeedRow = [
  string,
  string,
  string,
  boolean,
  number,
  number,
  number,
  number,
  number,
  number
]

export const BUDGET_CATALOG_SEED: SeedRow[] = [
  [
    'Aceite de Oliva Virgen Extra Premium 5L',
    'garrafa 5L',
    'oils',
    true,
    250,
    10,
    45,
    41.4,
    36,
    38.25
  ],
  ['Aceite de Oliva Virgen Extra 1L', 'botella 1L', 'oils', true, 580, 0, 12, 11.04, 9.6, 10.32],
  ['Jamón Ibérico de Bellota', 'pieza aprox. 7kg', 'cured-meats', true, 45, 0, 180, 171, 150, 162],
  ['Chorizo Ibérico', 'pieza aprox. 800g', 'cured-meats', true, 320, 5, 25, 23.75, 20, 22.5],
  ['Lomo Embuchado', 'pieza aprox. 1kg', 'cured-meats', false, 140, 0, 32, 30.4, 26, 28.8],
  ['Salchichón Ibérico', 'pieza aprox. 800g', 'cured-meats', false, 210, 0, 18, 17.1, 14.5, 16.2],
  ['Queso Manchego Curado', 'cuña aprox. 1kg', 'cheeses', false, 190, 0, 22, 20.9, 17.6, 19.8],
  [
    'Queso de Cabra Semicurado al Romero',
    'pieza aprox. 800g',
    'cheeses',
    false,
    95,
    0,
    16,
    15.2,
    12.8,
    14.4
  ],
  ['Queso Payoyo Curado', 'pieza aprox. 2kg', 'cheeses', false, 60, 0, 38, 36.1, 30.4, 34.2],
  [
    'Conserva de Pimientos del Piquillo',
    'tarro 290g',
    'preserves',
    false,
    400,
    0,
    4.5,
    4.28,
    3.6,
    4.05
  ],
  ['Anchoas del Cantábrico 00', 'lata 120g', 'preserves', false, 260, 0, 9.8, 9.31, 7.84, 8.82],
  [
    'Ventresca de Atún en Aceite de Oliva',
    'tarro 220g',
    'preserves',
    false,
    180,
    0,
    7.2,
    6.84,
    5.76,
    6.48
  ],
  ['Vino Tinto Jumilla Crianza', 'caja 6 botellas', 'wines', false, 85, 0, 54, 51.3, 43.2, 48.6],
  ['Vino Blanco Rueda Verdejo', 'caja 6 botellas', 'wines', false, 120, 0, 42, 39.9, 33.6, 37.8],
  ['Mermelada de Naranja Amarga', 'tarro 350g', 'sweets', false, 310, 0, 3.9, 3.71, 3.12, 3.51],
  ['Turrón de Jijona', 'tableta 300g', 'sweets', false, 150, 0, 8.5, 8.08, 6.8, 7.65],
  ['Almendra Marcona Frita', 'bolsa 1kg', 'nuts', false, 230, 0, 19, 18.05, 15.2, 17.1],
  ['Pistacho Tostado con Sal', 'bolsa 1kg', 'nuts', false, 175, 0, 21, 19.95, 16.8, 18.9],
  ['Pimentón de Murcia', 'lata 750g', 'condiments', false, 340, 0, 11, 10.45, 8.8, 9.9],
  ['Sal Marina en Escamas', 'tarro 250g', 'condiments', false, 280, 0, 5.2, 4.94, 4.16, 4.68],
  ['Vinagre de Jerez Reserva', 'botella 500ml', 'condiments', false, 220, 0, 6.4, 6.08, 5.12, 5.76]
]

const products: BudgetCatalogProductDto[] = BUDGET_CATALOG_SEED.map(
  (
    [description, format, categoryId, isPromotion, stock, erpDiscount, rate, max, min, mode],
    index
  ) => ({
    id: String(index + 1),
    reference: `PRS-${String(index + 1).padStart(4, '0')}`,
    description,
    format,
    packaging: format,
    categoryId,
    isPromotion,
    stock,
    erpDiscount,
    prices: { rate, max, min, mode }
  })
)

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Promociones primero y, dentro de cada grupo, orden alfabético por descripción.
const byPromotionThenDescription = (a: BudgetCatalogProductDto, b: BudgetCatalogProductDto) => {
  if (a.isPromotion !== b.isPromotion) return a.isPromotion ? -1 : 1
  return a.description.localeCompare(b.description, 'es')
}

export const budgetCatalogMock = {
  getCatalog: async (query: BudgetCatalogQuery = {}): Promise<BudgetCatalogDto> => {
    await wait(MOCK_DELAY_MS)

    const page = query.page && query.page > 0 ? query.page : 1
    const limit = query.limit && query.limit > 0 ? query.limit : 20
    const description = query.description?.trim().toLowerCase()
    const categoryId = query.categoryId

    const filtered = products
      .filter((product) => {
        if (description && !product.description.toLowerCase().includes(description)) return false
        if (categoryId && product.categoryId !== categoryId) return false
        return true
      })
      .sort(byPromotionThenDescription)

    const start = (page - 1) * limit

    return {
      pagination: {
        total: filtered.length,
        page,
        limit
      },
      items: filtered
        .slice(start, start + limit)
        .map((product) => ({ ...product, prices: { ...product.prices } }))
    }
  },

  getCategories: async (): Promise<BudgetCategoryDto[]> => {
    await wait(MOCK_DELAY_MS)
    return CATEGORIES.map((category) => ({ ...category }))
  }
}
