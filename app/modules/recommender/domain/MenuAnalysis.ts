import type { MenuAnalysisDto } from '../infra'

export type MenuDish = {
  name: string
  section: string
  ingredients: string[]
}

export type MenuAnalysis = {
  isMenu: boolean
  cuisine: string
  summary: string
  tags: string[]
  dishes: MenuDish[]
  categoryIds: string[]
}

export type MenuSection = {
  name: string
  dishes: MenuDish[]
}

export const buildMenuAnalysis = (dto: MenuAnalysisDto): MenuAnalysis => {
  return {
    isMenu: dto.isMenu,
    cuisine: dto.cuisine,
    summary: dto.summary ?? '',
    tags: dto.tags ?? [],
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

// Agrupa los platos por sección conservando el orden de la carta
export const groupDishesBySection = (dishes: MenuDish[]): MenuSection[] => {
  const sections = new Map<string, MenuDish[]>()
  for (const dish of dishes) {
    sections.set(dish.section, [...(sections.get(dish.section) ?? []), dish])
  }
  return [...sections].map(([name, sectionDishes]) => ({ name, dishes: sectionDishes }))
}
