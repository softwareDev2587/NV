export type MenuAnalysisDto = {
  isMenu: boolean
  // «Italiana», «Asador»…; '' si no se identifica
  cuisine: string
  sections: { name: string; dishes: { name: string; ingredients: string[] }[] }[]
  // Subconjunto de las familias del backend, máx. 6, por relevancia
  categoryIds: string[]
}
