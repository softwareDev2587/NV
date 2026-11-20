import { z } from 'zod'
import type { BudgetCatalogProduct } from '../../domain'

const STORAGE_KEY = 'nv:budget-preload:v4'
const MAX_PRODUCTS = 100

const promotionSchema = z.object({
  id: z.string(),
  code: z.string(),
  description: z.string(),
  validFrom: z.string(),
  validTo: z.string(),
  tiers: z.array(
    z.object({
      measure: z.enum(['boxes', 'units']),
      from: z.number(),
      to: z.number().nullable(),
      discountAmount: z.number(),
      discountPercent: z.number(),
      price: z.number()
    })
  )
})

const preloadSchema = z
  .array(
    z.object({
      id: z.string(),
      reference: z.string(),
      description: z.string(),
      format: z.string(),
      categoryId: z.string().nullable(),
      vatRate: z.number(),
      isNew: z.boolean(),
      isPromotion: z.boolean(),
      priceUnit: z.enum(['kg', 'unit']),
      saleModes: z.array(z.enum(['K', 'C', 'U'])),
      defaultSaleMode: z.enum(['K', 'C', 'U']),
      unitsPerBox: z.number().nullable(),
      kgPerUnit: z.number().nullable(),
      prices: z.object({
        rate: z.number(),
        max: z.number(),
        min: z.number(),
        mode: z.number()
      }),
      specialPrice: z
        .object({
          price: z.number().nullable(),
          discountPercent: z.number(),
          discountAmount: z.number(),
          finalPrice: z.number()
        })
        .nullable(),
      defaultPromotionId: z.string().nullable(),
      promotions: z.array(promotionSchema)
    })
  )
  .max(MAX_PRODUCTS)

// sessionStorage lo puede editar el usuario: lo que no encaja con la forma esperada se descarta entero
const readStorage = (): BudgetCatalogProduct[] => {
  if (!import.meta.client) return []
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = preloadSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

const writeStorage = (products: BudgetCatalogProduct[]) => {
  if (!import.meta.client) return
  try {
    if (products.length) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(products))
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Sin sessionStorage la precarga solo vive en memoria
  }
}

/**
 * Productos que otra pantalla (el recomendador) deja listos para el formulario de presupuesto.
 * Estado compartido respaldado en sessionStorage para sobrevivir a una recarga.
 */
export const useBudgetPreload = () => {
  const preload = useState<BudgetCatalogProduct[]>('budget-preload', () => [])

  const set = (products: BudgetCatalogProduct[]) => {
    preload.value = products
    writeStorage(products)
  }

  const clear = () => {
    preload.value = []
    writeStorage([])
  }

  // Devuelve la precarga y la vacía: solo se puede consumir una vez
  const consume = (): BudgetCatalogProduct[] => {
    const products = preload.value.length ? preload.value : readStorage()
    clear()
    return products
  }

  return { set, consume, clear }
}
