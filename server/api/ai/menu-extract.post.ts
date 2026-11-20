import { generateText, Output } from 'ai'
import { z } from 'zod'
import { MENU_EXTRACT_MODEL } from '../../ai/model'
import { buildMenuExtractPrompt } from '../../ai/prompts/menuExtract'
import { buildRecommenderContextPrompt } from '../../ai/prompts/recommenderContext'
import { recommenderContextSchema } from '../../ai/recommenderContextSchema'
import { BUDGETS_API_PATHS } from '~/modules/budgets/infra/budgetsApiPaths'
import {
  RECOMMENDER_MAX_CATEGORIES,
  RECOMMENDER_MAX_DISHES,
  RECOMMENDER_MAX_TAGS,
  RECOMMENDER_SUMMARY_MAX,
  RECOMMENDER_TAG_MAX
} from '~/modules/recommender/domain/recommenderLimits'

const MAX_IMAGE_BYTES = 600 * 1024
const MAX_TOTAL_BYTES = 3 * 1024 * 1024
// Longitud máxima del base64 de una imagen de MAX_IMAGE_BYTES, para no decodificar basura enorme
const MAX_IMAGE_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff]

const isJpeg = (bytes: Buffer) => JPEG_SIGNATURE.every((byte, index) => bytes[index] === byte)

const bodySchema = z
  .object({
    images: z
      .array(
        z.object({
          mediaType: z.literal('image/jpeg'),
          data: z
            .string()
            .regex(/^[A-Za-z0-9+/]+={0,2}$/)
            .max(MAX_IMAGE_BASE64_LENGTH)
        })
      )
      .min(1)
      .max(6),
    context: recommenderContextSchema
  })
  .superRefine(({ images }, context) => {
    let total = 0
    for (const image of images) {
      const bytes = Buffer.from(image.data, 'base64')
      total += bytes.length
      if (bytes.length > MAX_IMAGE_BYTES || !isJpeg(bytes)) {
        context.addIssue({ code: 'custom', message: 'Imagen no válida' })
        return
      }
    }
    if (total > MAX_TOTAL_BYTES) {
      context.addIssue({ code: 'custom', message: 'Las imágenes pesan demasiado' })
    }
  })

const outputSchema = z.object({
  isMenu: z.boolean(),
  cuisine: z.string().max(100),
  summary: z.string().max(RECOMMENDER_SUMMARY_MAX),
  tags: z.array(z.string().max(RECOMMENDER_TAG_MAX)).max(RECOMMENDER_MAX_TAGS),
  sections: z.array(
    z.object({
      name: z.string().max(200),
      dishes: z.array(
        z.object({
          name: z.string().max(200),
          ingredients: z.array(z.string().max(200)).max(30)
        })
      )
    })
  ),
  categoryIds: z.array(z.string())
})

type BackendCategory = { id: string; name: string }

export default defineLazyEventHandler(async () => {
  const openrouter = createOpenRouterProvider()

  return defineEventHandler(async (event) => {
    await requireUserSession(event)

    const { images, context } = await parseBody(event, bodySchema, 'Las imágenes no son válidas')

    const clientClosed = getRequestAbortSignal(event)

    // El backend valida token y rol antes de gastar IA: si responde 401/403, no se llama al modelo.
    const categories = await backendFetch<BackendCategory[]>(event, BUDGETS_API_PATHS.categories, {
      signal: clientClosed
    })

    try {
      const { output } = await generateText({
        model: openrouter.chat(MENU_EXTRACT_MODEL, { reasoning: { effort: 'none' } }),
        output: Output.object({ schema: outputSchema }),
        system: buildMenuExtractPrompt(
          categories,
          { maxCategories: RECOMMENDER_MAX_CATEGORIES, maxTags: RECOMMENDER_MAX_TAGS },
          buildRecommenderContextPrompt(context)
        ),
        messages: [
          {
            role: 'user',
            content: [
              ...images.map((image) => ({
                type: 'file' as const,
                data: image.data,
                mediaType: image.mediaType
              })),
              { type: 'text' as const, text: 'Analiza la carta de las fotos.' }
            ]
          }
        ],
        maxOutputTokens: 16384,
        abortSignal: modelAbortSignal(clientClosed)
      })

      const validIds = new Set(categories.map((category) => category.id))
      let remainingDishes = RECOMMENDER_MAX_DISHES

      // Sin datos del modelo que no cuadren con el backend: solo familias que existen, sin duplicados
      return {
        isMenu: output.isMenu,
        cuisine: output.cuisine,
        // Si no es una carta, sin análisis
        summary: output.isMenu ? output.summary.trim() : '',
        tags: output.isMenu
          ? [...new Set(output.tags.map((tag) => tag.trim()))].filter(Boolean)
          : [],
        sections: output.sections
          .map((section) => {
            const dishes = section.dishes.slice(0, remainingDishes)
            remainingDishes -= dishes.length
            return { ...section, dishes }
          })
          .filter((section) => section.dishes.length > 0),
        categoryIds: [...new Set(output.categoryIds)]
          .filter((id) => validIds.has(id))
          .slice(0, RECOMMENDER_MAX_CATEGORIES)
      }
    } catch (error) {
      handleModelError('menu-extract', error, clientClosed, 'No se ha podido analizar la carta')
    }
  })
})
