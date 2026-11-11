export type MenuAnalysisDto = {
  isMenu: boolean
  // «Italiana», «Asador»…; '' si no se identifica
  cuisine: string
  // Análisis de la carta en 2 o 3 frases, ≤ 500; '' si no es carta
  summary: string
  // ≤ 5 etiquetas de ≤ 40 caracteres; [] si no es carta
  tags: string[]
  sections: { name: string; dishes: { name: string; ingredients: string[] }[] }[]
  // Subconjunto de las familias del backend, máx. 6, por relevancia
  categoryIds: string[]
}
