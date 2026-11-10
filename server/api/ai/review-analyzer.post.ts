import { streamText, type UIMessage, convertToModelMessages } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { z } from 'zod'
import { AI_MODEL } from '../../ai/model'
import { buildReviewAnalyzerPrompt } from '../../ai/prompts/reviewAnalyzer'

const MAX_MESSAGES = 30
const MAX_PART_TEXT = 2000
// Las respuestas del asistente vuelven en el historial y suelen pasar de 2000 caracteres;
// el requestSizeLimiter de 100 KB acota el total
const MAX_ASSISTANT_PART_TEXT = 20_000
const MAX_REVIEWS = 10

const partsSchema = (maxText: number) =>
  z
    .array(
      z.looseObject({
        type: z.string().max(50),
        text: z.string().max(maxText).optional()
      })
    )
    .max(50)

const messageSchema = z.discriminatedUnion('role', [
  z.looseObject({
    id: z.string().max(100),
    role: z.literal('user'),
    parts: partsSchema(MAX_PART_TEXT)
  }),
  z.looseObject({
    id: z.string().max(100),
    role: z.literal('assistant'),
    parts: partsSchema(MAX_ASSISTANT_PART_TEXT)
  })
])

const bodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
  context: z
    .object({
      restaurantName: z.string().max(200),
      reviews: z
        .array(
          z.object({
            author: z.string().max(200).nullish(),
            text: z.string().max(MAX_PART_TEXT).nullish(),
            rating: z.number().min(0).max(5).nullish(),
            relativePublishTimeDescription: z.string().max(100).nullish()
          })
        )
        .max(MAX_REVIEWS)
    })
    .optional()
})

export default defineLazyEventHandler(async () => {
  const { googleGenerativeAiApiKey } = useRuntimeConfig()

  if (!googleGenerativeAiApiKey) {
    throw new Error('Missing GOOGLE_GENERATIVE_AI_API_KEY in runtimeConfig')
  }

  const google = createGoogleGenerativeAI({ apiKey: googleGenerativeAiApiKey })

  return defineEventHandler(async (event) => {
    // Cualquier rol con sesión: /maps lo ven todos los roles
    await requireUserSession(event)

    const parsed = bodySchema.safeParse(await readBody(event))
    if (!parsed.success) {
      throw createError({ statusCode: 400, message: 'Invalid request' })
    }
    const { messages, context } = parsed.data

    const result = streamText({
      model: google(AI_MODEL),
      system: buildReviewAnalyzerPrompt(
        context && {
          restaurantName: context.restaurantName,
          reviews: context.reviews.map((review) => ({
            author: review.author ?? undefined,
            text: review.text ?? undefined,
            rating: review.rating ?? undefined,
            relativePublishTimeDescription: review.relativePublishTimeDescription ?? undefined
          }))
        }
      ),
      messages: await convertToModelMessages(messages as UIMessage[])
    })

    return result.toUIMessageStreamResponse()
  })
})
