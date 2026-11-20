import {
  buildMenuAnalysis,
  buildRecommendation,
  type MenuAnalysis,
  type Recommendation
} from '../domain'
import type { AnalyzeMenuCommand, MatchMenuCommand } from './command'
import type { MenuAnalysisDto, MenuMatchDto } from './dto'
import { RECOMMENDER_API_PATHS } from './recommenderApiPaths'

// Llama a los server routes de Nuxt con $serverApi, no a la API del backend con $api
export const recommenderRepository = () => {
  const { $serverApi } = useNuxtApp()

  // `signal` permite cancelar el análisis (también al salir de la página)
  const post = <T>(path: string, body: Record<string, unknown>, signal?: AbortSignal) =>
    $serverApi<T>(path, { method: 'POST', body, signal })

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

    return buildRecommendation(response, analysis, command.context?.target?.product ?? null)
  }

  return {
    analyzeMenu,
    matchMenu
  }
}
