// Cuestionario de contexto del restaurante (SPEC 26). Puro: lo importa server/ por ruta de archivo.

export const PRODUCTION_STYLES = [
  'fromScratch',
  'preparedIngredients',
  'basesAndSauces',
  'readyToRegenerate',
  'dependsOnDish'
] as const
export const IMPROVEMENT_PRIORITIES = [
  'reduceCost',
  'saveTime',
  'reduceWaste',
  'consistentQuality',
  'improveQuality',
  'newProducts'
] as const
export const DEMAND_TYPES = ['stable', 'irregular'] as const
export const PREPARATION_TYPES = ['onDemand', 'inAdvance', 'both'] as const
export const FREEZER_CAPACITIES = ['none', 'limited', 'large'] as const
export const FRIDGE_CAPACITIES = ['limited', 'large'] as const
export const KITCHEN_EQUIPMENT = ['oven', 'fryer', 'griddle', 'microwave', 'bainMarie'] as const
export const PRODUCT_STATES = ['fresh', 'frozen', 'both'] as const

export type ProductionStyle = (typeof PRODUCTION_STYLES)[number]
export type ImprovementPriority = (typeof IMPROVEMENT_PRIORITIES)[number]
export type DemandType = (typeof DEMAND_TYPES)[number]
export type PreparationType = (typeof PREPARATION_TYPES)[number]
export type FreezerCapacity = (typeof FREEZER_CAPACITIES)[number]
export type FridgeCapacity = (typeof FRIDGE_CAPACITIES)[number]
export type KitchenEquipment = (typeof KITCHEN_EQUIPMENT)[number]
export type ProductState = (typeof PRODUCT_STATES)[number]

// Longitud máxima de cada texto libre del cuestionario
export const RECOMMENDER_CONTEXT_TEXT_MAX = Object.freeze({
  dependsOnDishDetail: 300,
  bestSellers: 300,
  product: 120,
  current: 200,
  issue: 200,
  desiredPrice: 100,
  requirements: 300
})

export type RecommenderContext = {
  production: { styles: ProductionStyle[]; dependsOnDishDetail: string }
  // Máx. 2
  priorities: ImprovementPriority[]
  service: {
    regularCovers: number | null
    peakCovers: number | null
    demand: DemandType | null
    preparation: PreparationType | null
    bestSellers: string
  }
  storage: {
    freezer: FreezerCapacity | null
    fridge: FridgeCapacity | null
    equipment: KitchenEquipment[]
  }
  target: {
    product: string
    current: string
    issue: string
    desiredPrice: string
    requirements: string
  }
  productState: ProductState | null
}

export const emptyRecommenderContext = (): RecommenderContext => ({
  production: { styles: [], dependsOnDishDetail: '' },
  priorities: [],
  service: {
    regularCovers: null,
    peakCovers: null,
    demand: null,
    preparation: null,
    bestSellers: ''
  },
  storage: { freezer: null, fridge: null, equipment: [] },
  target: { product: '', current: '', issue: '', desiredPrice: '', requirements: '' },
  productState: null
})

const hasText = (value: string) => value.trim().length > 0

export type RecommenderQuestion = keyof RecommenderContext

// Las seis preguntas, en el orden del cuestionario
export const RECOMMENDER_QUESTIONS: RecommenderQuestion[] = [
  'production',
  'priorities',
  'service',
  'storage',
  'target',
  'productState'
]

// Si cada pregunta tiene al menos una respuesta
export const questionAnswers = (
  context: RecommenderContext
): Record<RecommenderQuestion, boolean> => {
  const { production, priorities, service, storage, target, productState } = context
  return {
    production: production.styles.length > 0,
    priorities: priorities.length > 0,
    service:
      service.regularCovers !== null ||
      service.peakCovers !== null ||
      service.demand !== null ||
      service.preparation !== null ||
      hasText(service.bestSellers),
    storage: storage.freezer !== null || storage.fridge !== null || storage.equipment.length > 0,
    target: Object.values(target).some(hasText),
    productState: productState !== null
  }
}

// Preguntas con al menos una respuesta (0..6)
export const answeredQuestions = (context: RecommenderContext): number =>
  Object.values(questionAnswers(context)).filter(Boolean).length

// La tarifa solo viaja con los candidatos cuando el coste importa. Admite también el command.
export const needsPrices = (
  context:
    { priorities?: readonly ImprovementPriority[]; target?: { desiredPrice?: string } } | undefined
): boolean =>
  !!context?.priorities?.includes('reduceCost') || hasText(context?.target?.desiredPrice ?? '')
