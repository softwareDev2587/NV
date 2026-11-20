import { buildBudgetCatalogProduct, type BudgetCatalogProduct } from '~/modules/budgets'
import type { MenuMatchDto } from '../infra'
import type { MenuAnalysis, MenuDish } from './MenuAnalysis'

export type RecommendationKind = 'alternative' | 'direct' | 'suggested'

export type RecommendationItem = {
  // Trae precios e IVA para crear la línea del presupuesto
  product: BudgetCatalogProduct
  kind: RecommendationKind
  // Platos que lo justifican (directos)
  dishes: string[]
  // Motivo corto (sugeridos y alternativas)
  reason: string | null
}

export type Recommendation = {
  cuisine: string
  summary: string
  tags: string[]
  dishes: MenuDish[]
  items: RecommendationItem[]
  // Producto objetivo de la pregunta 5; null si no se indicó (no se pinta el bloque)
  alternativesFor: string | null
}

export const buildRecommendation = (
  dto: MenuMatchDto,
  analysis: MenuAnalysis,
  alternativesFor: string | null = null
): Recommendation => {
  const reasoned = (kind: RecommendationKind, items: MenuMatchDto['suggested']) =>
    items.map((item): RecommendationItem => ({
      product: buildBudgetCatalogProduct(item.product),
      kind,
      dishes: [],
      reason: item.reason
    }))

  return {
    cuisine: analysis.cuisine,
    summary: analysis.summary,
    tags: analysis.tags,
    dishes: analysis.dishes,
    alternativesFor,
    items: [
      ...reasoned('alternative', dto.alternatives ?? []),
      ...dto.direct.map((item): RecommendationItem => ({
        product: buildBudgetCatalogProduct(item.product),
        kind: 'direct',
        dishes: item.dishes,
        reason: null
      })),
      ...reasoned('suggested', dto.suggested)
    ]
  }
}

// Nombres de los platos que justifican algún producto directo (cobertura de la carta)
export const coveredDishes = (items: RecommendationItem[]): Set<string> =>
  new Set(items.filter((item) => item.kind === 'direct').flatMap((item) => item.dishes))
