import type { H3Event } from 'h3'
import { generateText, Output } from 'ai'
import { z } from 'zod'
import { MENU_MATCH_MODEL } from '../../ai/model'
import { buildMenuMatchPrompt } from '../../ai/prompts/menuMatch'
import { BUDGETS_API_PATHS } from '~/modules/budgets/infra/budgetsApiPaths'
import type { BudgetCatalogDto, BudgetCatalogProductDto } from '~/modules/budgets/infra/dto'
import { normalizeDishName } from '~/modules/recommender/domain/dishName'
import {
  RECOMMENDER_CATALOG_PAGE_LIMIT,
  RECOMMENDER_MAX_CANDIDATES,
  RECOMMENDER_MAX_CATEGORIES,
  RECOMMENDER_MAX_DIRECT,
  RECOMMENDER_MAX_SUGGESTED
} from '~/modules/recommender/domain/recommenderLimits'

const MAX_DISHES = 200
const MAX_TEXT = 200
const MAX_INGREDIENTS = 30
const MODEL_TIMEOUT_MS = 60_000

const text = z.string().max(MAX_TEXT)

const bodySchema = z.object({
  cuisine: text,
  dishes: z
    .array(
      z.object({
        name: text,
        section: text,
        ingredients: z.array(text).max(MAX_INGREDIENTS)
      })
    )
    .min(1)
    .max(MAX_DISHES),
  // guid y no uuid: el backend solo exige el formato 8-4-4-4-12, no una versión concreta
  categoryIds: z.array(z.guid()).min(1).max(RECOMMENDER_MAX_CATEGORIES)
})

const outputSchema = z.object({
  direct: z.array(
    z.object({
      productId: z.string(),
      dishes: z.array(z.string().max(MAX_TEXT)).max(10)
    })
  ),
  suggested: z.array(
    z.object({
      productId: z.string(),
      reason: z.string().max(300)
    })
  )
})

/**
 * Candidatos de las familias, en su orden de relevancia y con un máximo de 5.000.
 * 1. Primera página de cada familia en paralelo.
 * 2. Con los `total`, se reparte lo que queda del tope por orden de relevancia.
 * 3. Solo se piden, en paralelo, las páginas asignadas.
 */
const fetchCandidates = async (
  event: H3Event,
  categoryIds: string[],
  signal: AbortSignal
): Promise<BudgetCatalogProductDto[]> => {
  const fetchPage = (categoryId: string, page: number) =>
    backendFetch<BudgetCatalogDto>(event, BUDGETS_API_PATHS.catalog, {
      query: { categoryId, limit: RECOMMENDER_CATALOG_PAGE_LIMIT, page },
      signal
    })

  const firstPages = await Promise.all(categoryIds.map((categoryId) => fetchPage(categoryId, 1)))

  // Las primeras páginas ya están pedidas: lo que queda del tope se reparte entre el resto
  let budget = Math.max(
    RECOMMENDER_MAX_CANDIDATES - firstPages.reduce((sum, first) => sum + first.items.length, 0),
    0
  )
  const assignedPages = firstPages.map((first) => {
    const { total, limit } = first.pagination
    const pending = Math.min(Math.max(total - first.items.length, 0), budget)
    budget -= pending
    return limit > 0 ? Math.ceil(pending / limit) : 0
  })

  const restPages = await Promise.all(
    categoryIds.map((categoryId, index) =>
      Promise.all(
        Array.from({ length: assignedPages[index]! }, (_, page) => fetchPage(categoryId, page + 2))
      )
    )
  )

  return firstPages.flatMap((first, index) => [
    ...first.items,
    ...restPages[index]!.flatMap((page) => page.items)
  ])
}

export default defineLazyEventHandler(async () => {
  const openrouter = createOpenRouterProvider()

  return defineEventHandler(async (event) => {
    await requireUserSession(event)

    const parsed = bodySchema.safeParse(await readBody(event))
    if (!parsed.success) {
      throw createError({ statusCode: 400, message: 'Los datos de la carta no son válidos' })
    }
    const { cuisine, dishes, categoryIds } = parsed.data
    const clientClosed = getRequestAbortSignal(event)

    // El backend valida token y rol antes de gastar IA: un 401/403 corta aquí sin llamar al modelo.
    // Se llena por el orden de relevancia de las familias, sin repetir productos
    const candidates = new Map<string, BudgetCatalogProductDto>()
    for (const product of await fetchCandidates(event, categoryIds, clientClosed)) {
      if (candidates.size >= RECOMMENDER_MAX_CANDIDATES) break
      candidates.set(product.id, product)
    }

    if (!candidates.size) return { direct: [], suggested: [] }

    try {
      const { output } = await generateText({
        model: openrouter.chat(MENU_MATCH_MODEL, { reasoning: { effort: 'none' } }),
        output: Output.object({ schema: outputSchema }),
        system: buildMenuMatchPrompt(
          cuisine,
          dishes,
          [...candidates.values()].map(({ id, description, format, categoryId }) => ({
            id,
            description,
            format,
            categoryId
          })),
          { maxDirect: RECOMMENDER_MAX_DIRECT, maxSuggested: RECOMMENDER_MAX_SUGGESTED }
        ),
        messages: [{ role: 'user', content: 'Elige los productos para esta carta.' }],
        maxOutputTokens: 16384,
        abortSignal: AbortSignal.any([AbortSignal.timeout(MODEL_TIMEOUT_MS), clientClosed])
      })

      // Solo productos que el backend ha enviado, sin duplicados y sin repetir entre bloques
      const seen = new Set<string>()
      const take = <T extends { productId: string }>(items: T[], max: number) => {
        const accepted: T[] = []
        for (const item of items) {
          if (accepted.length >= max) break
          if (!candidates.has(item.productId) || seen.has(item.productId)) continue
          seen.add(item.productId)
          accepted.push(item)
        }
        return accepted
      }

      // Solo platos de la carta enviada, con su nombre exacto y sin repetir. Si el modelo copia
      // la sección entre corchetes o los ingredientes entre paréntesis, se prueba también sin ellos.
      const dishNames = new Map(dishes.map((dish) => [normalizeDishName(dish.name), dish.name]))
      const findDish = (name: string) =>
        dishNames.get(normalizeDishName(name)) ??
        dishNames.get(
          normalizeDishName(
            name
              .replace(/^\s*\[[^\]]*\]/, '')
              .replace(/\([^)]*\)\s*$/, '')
              .split('|')[0]!
          )
        )
      const knownDishes = (names: string[]) => [
        ...new Set(names.map(findDish).filter((name): name is string => !!name))
      ]

      const direct = take(output.direct, RECOMMENDER_MAX_DIRECT)
      const suggested = take(output.suggested, RECOMMENDER_MAX_SUGGESTED)

      return {
        direct: direct.map((item) => ({
          product: candidates.get(item.productId)!,
          dishes: knownDishes(item.dishes)
        })),
        suggested: suggested.map((item) => ({
          product: candidates.get(item.productId)!,
          reason: item.reason
        }))
      }
    } catch (error) {
      // Una cancelación del cliente no es un fallo del modelo: no se registra
      if (clientClosed.aborted) {
        throw createError({ statusCode: 499, message: 'Análisis cancelado' })
      }
      console.error(
        '[menu-match] fallo del modelo',
        error instanceof Error ? `${error.name}: ${error.message.slice(0, 200)}` : ''
      )
      throw createError({ statusCode: 502, message: 'No se han podido buscar los productos' })
    }
  })
})
