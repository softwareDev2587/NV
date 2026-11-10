// Clave para comparar nombres de platos: sin mayúsculas, tildes ni espacios sobrantes
export const normalizeDishName = (name: string): string =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
