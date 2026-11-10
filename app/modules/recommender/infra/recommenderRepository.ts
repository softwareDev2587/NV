import type { FetchError } from 'ofetch'
import {
  buildMenuAnalysis,
  buildRecommendation,
  type MenuAnalysis,
  type Recommendation
} from '../domain'
import type { AnalyzeMenuCommand, MatchMenuCommand } from './command'
import type { MenuAnalysisDto, MenuMatchDto } from './dto'
import { RECOMMENDER_API_PATHS } from './recommenderApiPaths'

// Llama a los server routes de Nuxt con $fetch, no a la API del backend con $api
export const recommenderRepository = () => {
  const { $refreshAccessToken } = useNuxtApp()
  const { clear } = useUserSession()

  // Ante un 401 renueva el token y reintenta una vez; si no se puede, vuelve a /login como $api.
  // `signal` permite cancelar el análisis (también al salir de la página).
  const post = async <T>(
    path: string,
    body: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<T> => {
    const request = () => $fetch(path, { method: 'POST', body, signal }) as Promise<T>
    try {
      return await request()
    } catch (err) {
      if ((err as FetchError).response?.status !== 401 || signal?.aborted) throw err

      if (!(await $refreshAccessToken())) {
        await clear()
        await navigateTo('/login')
        throw err
      }

      return await request()
    }
  }

  const analyzeMenu = async (
    command: AnalyzeMenuCommand,
    signal?: AbortSignal
  ): Promise<MenuAnalysis> => {
    const response = await post<MenuAnalysisDto>(RECOMMENDER_API_PATHS.menuExtract, command, signal)

    return buildMenuAnalysis(response)
  }

  const matchMenu = async (
    command: MatchMenuCommand,
    analysis: MenuAnalysis,
    signal?: AbortSignal
  ): Promise<Recommendation> => {
    const response = await post<MenuMatchDto>(RECOMMENDER_API_PATHS.menuMatch, command, signal)

    return buildRecommendation(response, analysis)
  }

  return {
    analyzeMenu,
    matchMenu
  }
}
