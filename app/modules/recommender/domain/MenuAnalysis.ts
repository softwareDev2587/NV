import type { MenuAnalysisDto } from '../infra'

export type MenuDish = {
  name: string
  section: string
  ingredients: string[]
}

export type MenuAnalysis = {
  isMenu: boolean
  cuisine: string
  dishes: MenuDish[]
  categoryIds: string[]
}

export const buildMenuAnalysis = (dto: MenuAnalysisDto): MenuAnalysis => {
  return {
    isMenu: dto.isMenu,
    cuisine: dto.cuisine,
    dishes: dto.sections.flatMap((section) =>
      section.dishes.map((dish) => ({
        name: dish.name,
        section: section.name,
        ingredients: dish.ingredients
      }))
    ),
    categoryIds: dto.categoryIds
  }
}
