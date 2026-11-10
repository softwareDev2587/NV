export type MatchMenuCommand = {
  cuisine: string
  dishes: { name: string; section: string; ingredients: string[] }[]
  // de 1 a 6 UUID
  categoryIds: string[]
}
