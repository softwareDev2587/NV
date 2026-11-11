import { createGoogleGenerativeAI } from '@ai-sdk/google'

export const createGoogleProvider = () => {
  const { googleGenerativeAiApiKey } = useRuntimeConfig()

  if (!googleGenerativeAiApiKey) {
    throw new Error('Missing GOOGLE_GENERATIVE_AI_API_KEY in runtimeConfig')
  }

  return createGoogleGenerativeAI({ apiKey: googleGenerativeAiApiKey })
}
