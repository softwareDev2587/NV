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
  const analyzeMenu = async (command: AnalyzeMenuCommand): Promise<MenuAnalysis> => {
    const response = await $fetch<MenuAnalysisDto>(RECOMMENDER_API_PATHS.menuExtract, {
      method: 'POST',
      body: command
    })

    return buildMenuAnalysis(response)
  }

  const matchMenu = async (
    command: MatchMenuCommand,
    analysis: MenuAnalysis
  ): Promise<Recommendation> => {
    const response = await $fetch<MenuMatchDto>(RECOMMENDER_API_PATHS.menuMatch, {
      method: 'POST',
      body: command
    })

    return buildRecommendation(response, analysis)
  }

  return {
    analyzeMenu,
    matchMenu
  }
}
