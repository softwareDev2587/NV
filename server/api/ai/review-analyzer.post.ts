import { streamText, type UIMessage, convertToModelMessages } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { AI_MODEL } from '../../ai/model'
import { buildReviewAnalyzerPrompt } from '../../ai/prompts/reviewAnalyzer'

interface ReviewAnalyzerBody {
  messages: UIMessage[]
  context?: {
    reviews: Array<{
      author?: string
      text?: string
      rating?: number
      relativePublishTimeDescription?: string
    }>
    restaurantName: string
  }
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
      model: google(AI_MODEL),
      system: buildReviewAnalyzerPrompt(body.context),
      messages: await convertToModelMessages(body.messages)
    })

    return result.toUIMessageStreamResponse()
  })
})
