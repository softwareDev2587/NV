import { z } from 'zod'
import {
  DEMAND_TYPES,
  FREEZER_CAPACITIES,
  FRIDGE_CAPACITIES,
  IMPROVEMENT_PRIORITIES,
  KITCHEN_EQUIPMENT,
  PREPARATION_TYPES,
  PRODUCT_STATES,
  PRODUCTION_STYLES,
  RECOMMENDER_CONTEXT_TEXT_MAX as TEXT_MAX
} from '~/modules/recommender/domain/RecommenderContext'
import {
  RECOMMENDER_MAX_COVERS,
  RECOMMENDER_MAX_PRIORITIES
} from '~/modules/recommender/domain/recommenderLimits'

// Listas de enums sin repetidos
const enumList = <T extends readonly [string, ...string[]]>(
  values: T,
  max: number = values.length
) =>
  z
    .array(z.enum(values))
    .max(max)
    .refine((items) => new Set(items).size === items.length)

const covers = z.number().int().min(0).max(RECOMMENDER_MAX_COVERS)

// Cuestionario del cliente (SPEC 26), compartido por menu-extract y menu-match. Todo opcional.
export const recommenderContextSchema = z
  .object({
    production: z
      .object({
        styles: enumList(PRODUCTION_STYLES),
        dependsOnDishDetail: z.string().max(TEXT_MAX.dependsOnDishDetail)
      })
      .partial()
      .strict(),
    priorities: enumList(IMPROVEMENT_PRIORITIES, RECOMMENDER_MAX_PRIORITIES),
    service: z
      .object({
        regularCovers: covers,
        peakCovers: covers,
        demand: z.enum(DEMAND_TYPES),
        preparation: z.enum(PREPARATION_TYPES),
        bestSellers: z.string().max(TEXT_MAX.bestSellers)
      })
      .partial()
      .strict(),
    storage: z
      .object({
        freezer: z.enum(FREEZER_CAPACITIES),
        fridge: z.enum(FRIDGE_CAPACITIES),
        equipment: enumList(KITCHEN_EQUIPMENT)
      })
      .partial()
      .strict(),
    target: z
      .object({
        product: z.string().max(TEXT_MAX.product),
        current: z.string().max(TEXT_MAX.current),
        issue: z.string().max(TEXT_MAX.issue),
        desiredPrice: z.string().max(TEXT_MAX.desiredPrice),
        requirements: z.string().max(TEXT_MAX.requirements)
      })
      .partial()
      .strict(),
    productState: z.enum(PRODUCT_STATES)
  })
  .partial()
  .strict()
  .optional()

export type RecommenderContextInput = z.infer<typeof recommenderContextSchema>
