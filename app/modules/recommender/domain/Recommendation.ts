import { buildBudgetCatalogProduct, type BudgetCatalogProduct } from '~/modules/budgets/domain'
import type { MenuMatchDto } from '../infra'
import type { MenuAnalysis, MenuDish } from './MenuAnalysis'

export type RecommendationKind = 'direct' | 'suggested'

export type RecommendationItem = {
  // Trae precios e IVA para crear la línea del presupuesto
  product: BudgetCatalogProduct
  kind: RecommendationKind
  // Platos que lo justifican (directos)
  dishes: string[]
  // Motivo corto (sugeridos)
  reason: string | null
}

export type Recommendation = {
  cuisine: string
  summary: string
  tags: string[]
  dishes: MenuDish[]
  items: RecommendationItem[]
}

export const buildRecommendation = (dto: MenuMatchDto, analysis: MenuAnalysis): Recommendation => {
  return {
    cuisine: analysis.cuisine,
    summary: analysis.summary,
    tags: analysis.tags,
    dishes: analysis.dishes,
    items: [
      ...dto.direct.map((item): RecommendationItem => ({
        product: buildBudgetCatalogProduct(item.product),
        kind: 'direct',
        dishes: item.dishes,
        reason: null
      })),
      ...dto.suggested.map((item): RecommendationItem => ({
        product: buildBudgetCatalogProduct(item.product),
        kind: 'suggested',
        dishes: [],
        reason: item.reason
      }))
    ]
  }
}

// Nombres de los platos que justifican algún producto directo (cobertura de la carta)
export const coveredDishes = (items: RecommendationItem[]): Set<string> =>
  new Set(items.filter((item) => item.kind === 'direct').flatMap((item) => item.dishes))
