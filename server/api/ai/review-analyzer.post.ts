import { streamText, type UIMessage, convertToModelMessages } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'

interface ReviewAnalyzerBody {
  messages: UIMessage[]
  context?: {
    reviews: Array<{
      authorName?: string
      text?: string
      rating?: number
      relativePublishTimeDescription?: string
    }>
    restaurantName: string
  }
}

function buildSystemPrompt(context?: ReviewAnalyzerBody['context']): string {
  const base = `Eres un analista experto en reseñas de restaurantes. Tu trabajo es analizar las reseñas de los clientes y proporcionar insights útiles al usuario.

Responde siempre en español. Sé conciso pero informativo. Usa datos concretos de las reseñas cuando sea posible.

Puedes:
- Resumir el sentimiento general de las reseñas
- Identificar puntos fuertes y débiles del restaurante
- Detectar patrones o temas recurrentes
- Responder preguntas específicas sobre lo que dicen los clientes`

  if (!context?.reviews?.length) {
    return `${base}\n\nNo hay reseñas disponibles para este restaurante.`
  }

  const restaurantName = context.restaurantName || 'el restaurante'
  const reviews = context.reviews
    .slice(0, 10)
    .map((r, i) => {
      const text = r.text ? r.text.slice(0, 500) : 'Sin comentario'
      const author = r.authorName || 'Anónimo'
      const rating = r.rating ? `${r.rating}/5` : 'Sin valoración'
      return `Reseña ${i + 1} - ${author} (${rating}): ${text}`
    })
    .join('\n')

  return `${base}\n\nRestaurante: ${restaurantName}\n\nReseñas disponibles:\n${reviews}`
}

export default defineLazyEventHandler(async () => {
  const { googleGenerativeAiApiKey } = useRuntimeConfig()

  if (!googleGenerativeAiApiKey) {
    throw new Error('Missing GOOGLE_GENERATIVE_AI_API_KEY in runtimeConfig')
  }

  const google = createGoogleGenerativeAI({ apiKey: googleGenerativeAiApiKey })

  return defineEventHandler(async (event) => {
    const body = await readBody<ReviewAnalyzerBody>(event)

    if (!body?.messages?.length) {
      throw createError({ statusCode: 400, statusMessage: 'Messages are required' })
    }

    const result = streamText({
      model: google('gemini-2.0-flash'),
      system: buildSystemPrompt(body.context),
      messages: await convertToModelMessages(body.messages)
    })

    return result.toUIMessageStreamResponse()
  })
})
