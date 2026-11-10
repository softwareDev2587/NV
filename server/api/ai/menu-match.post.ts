import { generateText, Output } from 'ai'
import { z } from 'zod'
import { MENU_MATCH_MODEL } from '../../ai/model'
import { buildMenuMatchPrompt } from '../../ai/prompts/menuMatch'
import { BUDGETS_API_PATHS } from '~/modules/budgets/infra/budgetsApiPaths'
import type { BudgetCatalogDto, BudgetCatalogProductDto } from '~/modules/budgets/infra/dto'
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

// Pide la primera página de una familia y, con su total, el resto en paralelo.
// Entre todas las familias no se piden más páginas de las que caben en el tope de candidatos.
const fetchCategoryProducts = async (
  event: Parameters<typeof backendFetch>[0],
  categoryId: string,
  fetched: { count: number }
): Promise<BudgetCatalogProductDto[]> => {
  const fetchPage = async (page: number) => {
    const response = await backendFetch<BudgetCatalogDto>(event, BUDGETS_API_PATHS.catalog, {
      query: { categoryId, limit: RECOMMENDER_CATALOG_PAGE_LIMIT, page }
    })
    fetched.count += response.items.length
    return response
  }

  const first = await fetchPage(1)
  const { total, limit } = first.pagination
  const remainingPages = limit > 0 ? Math.ceil(total / limit) - 1 : 0
  const allowedPages = Math.ceil(Math.max(RECOMMENDER_MAX_CANDIDATES - fetched.count, 0) / limit)
  const pages = await Promise.all(
    Array.from({ length: Math.min(remainingPages, allowedPages) }, (_, index) =>
      fetchPage(index + 2)
    )
  )

  return [first, ...pages].flatMap((page) => page.items)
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

    // El backend valida token y rol antes de gastar IA: un 401/403 corta aquí sin llamar al modelo.
    const fetched = { count: 0 }
    const perCategory = await Promise.all(
      categoryIds.map((categoryId) => fetchCategoryProducts(event, categoryId, fetched))
    )

    // Se llena por el orden de relevancia de las familias, sin repetir productos
    const candidates = new Map<string, BudgetCatalogProductDto>()
    for (const product of perCategory.flat()) {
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
        abortSignal: AbortSignal.timeout(MODEL_TIMEOUT_MS)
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

      const direct = take(output.direct, RECOMMENDER_MAX_DIRECT)
      const suggested = take(output.suggested, RECOMMENDER_MAX_SUGGESTED)

      return {
        direct: direct.map((item) => ({
          product: candidates.get(item.productId)!,
          dishes: item.dishes
        })),
        suggested: suggested.map((item) => ({
          product: candidates.get(item.productId)!,
          reason: item.reason
        }))
      }
    } catch (error) {
      console.error(
        '[menu-match] fallo del modelo',
        error instanceof Error ? `${error.name}: ${error.message.slice(0, 200)}` : ''
      )
      throw createError({ statusCode: 502, message: 'No se han podido buscar los productos' })
    }
  })
})
