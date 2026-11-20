import type { RecommenderContextInput } from '../recommenderContextSchema'

// Textos del prompt para cada valor del cuestionario (los de la UI están en recommender.es.ts)
const LABELS = {
  production: {
    fromScratch: 'elaboracion propia casi completa',
    preparedIngredients: 'compra ingredientes limpios, cortados o porcionados',
    basesAndSauces: 'utiliza bases, salsas o preparaciones intermedias',
    readyToRegenerate: 'utiliza platos listos para regenerar',
    dependsOnDish: 'depende del plato'
  },
  priorities: {
    reduceCost: 'reducir coste por racion',
    saveTime: 'ahorrar tiempo o suplir falta de personal',
    reduceWaste: 'reducir mermas',
    consistentQuality: 'mantener una calidad constante',
    improveQuality: 'mejorar calidad o diferenciarse',
    newProducts: 'incorporar novedades, productos de temporada o fuera de carta'
  },
  demand: { stable: 'estable', irregular: 'irregular' },
  preparation: {
    onDemand: 'al momento',
    inAdvance: 'con antelacion',
    both: 'al momento y con antelacion'
  },
  freezer: { none: 'ninguna', limited: 'limitada', large: 'amplia' },
  fridge: { limited: 'limitada', large: 'amplia' },
  equipment: {
    oven: 'horno',
    fryer: 'freidora',
    griddle: 'plancha',
    microwave: 'microondas',
    bainMarie: 'bano maria'
  },
  productState: { fresh: 'solo fresco', frozen: 'solo congelado', both: 'fresco y congelado' }
} as const

const line = (label: string, value: string | undefined) => (value ? `- ${label}: ${value}` : '')

/**
 * Contexto del restaurante en lineas de texto; '' si no hay contexto.
 * Son respuestas del comercial: el prompt que lo usa debe tratarlas como datos.
 */
export function buildRecommenderContextPrompt(context: RecommenderContextInput): string {
  if (!context) return ''
  const { production, priorities, service, storage, target, productState } = context

  const covers = [
    service?.regularCovers !== undefined ? `${service.regularCovers} en un dia habitual` : '',
    service?.peakCovers !== undefined ? `${service.peakCovers} en un dia fuerte` : ''
  ].filter(Boolean)

  const lines = [
    line('Elaboracion', production?.styles?.map((style) => LABELS.production[style]).join('; ')),
    line('Platos que dependen (elaboracion)', production?.dependsOnDishDetail),
    line(
      'Prioridades del cliente',
      priorities?.map((priority) => LABELS.priorities[priority]).join('; ')
    ),
    line('Comensales', covers.join(', ')),
    line('Demanda', service?.demand && LABELS.demand[service.demand]),
    line('Preparacion', service?.preparation && LABELS.preparation[service.preparation]),
    line('Platos mas vendidos por semana', service?.bestSellers),
    line('Congelacion', storage?.freezer && LABELS.freezer[storage.freezer]),
    line('Refrigeracion', storage?.fridge && LABELS.fridge[storage.fridge]),
    line('Equipos', storage?.equipment?.map((item) => LABELS.equipment[item]).join(', ')),
    line('Tipo de producto', productState && LABELS.productState[productState]),
    line('Producto o plato que quiere cambiar o incorporar', target?.product),
    line('Que utiliza actualmente', target?.current),
    line('Que le falla', target?.issue),
    line('Precio de compra o coste por racion deseado', target?.desiredPrice),
    line('Requisitos imprescindibles', target?.requirements)
  ].filter(Boolean)

  return lines.join('\n')
}
