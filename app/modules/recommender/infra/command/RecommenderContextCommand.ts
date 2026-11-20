import type {
  DemandType,
  FreezerCapacity,
  FridgeCapacity,
  ImprovementPriority,
  KitchenEquipment,
  PreparationType,
  ProductionStyle,
  ProductState,
  RecommenderContext
} from '../../domain/RecommenderContext'

// Misma forma que RecommenderContext, sin campos vacíos: textos '', null y listas vacías se omiten
export type RecommenderContextCommand = {
  production?: { styles?: ProductionStyle[]; dependsOnDishDetail?: string }
  priorities?: ImprovementPriority[]
  service?: {
    regularCovers?: number
    peakCovers?: number
    demand?: DemandType
    preparation?: PreparationType
    bestSellers?: string
  }
  storage?: {
    freezer?: FreezerCapacity
    fridge?: FridgeCapacity
    equipment?: KitchenEquipment[]
  }
  target?: {
    product?: string
    current?: string
    issue?: string
    desiredPrice?: string
    requirements?: string
  }
  productState?: ProductState
}

// Quita las claves vacías; devuelve undefined si no queda ninguna
const compact = <T extends Record<string, unknown>>(value: T): Partial<T> | undefined => {
  const entries = Object.entries(value).filter(([, item]) => {
    if (item === null || item === undefined) return false
    if (typeof item === 'string') return item.length > 0
    if (Array.isArray(item)) return item.length > 0
    return true
  })
  return entries.length ? (Object.fromEntries(entries) as Partial<T>) : undefined
}

export const buildRecommenderContextCommand = (
  context: RecommenderContext
): RecommenderContextCommand | undefined => {
  const { production, priorities, service, storage, target, productState } = context
  const styles = production.styles

  return compact({
    production: compact({
      styles,
      // El detalle solo tiene sentido con «Depende del plato»
      dependsOnDishDetail: styles.includes('dependsOnDish')
        ? production.dependsOnDishDetail.trim()
        : ''
    }),
    priorities,
    service: compact({ ...service, bestSellers: service.bestSellers.trim() }),
    storage: compact(storage),
    target: compact({
      product: target.product.trim(),
      current: target.current.trim(),
      issue: target.issue.trim(),
      desiredPrice: target.desiredPrice.trim(),
      requirements: target.requirements.trim()
    }),
    productState
  }) as RecommenderContextCommand | undefined
}
