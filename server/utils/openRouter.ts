import { createOpenRouter } from '@openrouter/ai-sdk-provider'

export const createOpenRouterProvider = () => {
  const { openrouterApiKey } = useRuntimeConfig()

  if (!openrouterApiKey) {
    throw new Error('Missing NUXT_OPENROUTER_API_KEY in runtimeConfig')
  }

  return createOpenRouter({ apiKey: openrouterApiKey })
}
