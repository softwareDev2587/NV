// Modelo de Gemini de todas las rutas de IA
export const AI_MODEL = 'gemini-3.8-flash'

// Modelos del recomendador. Uno por ruta: la extracción lee fotos (necesita visión)
// y el casado solo trabaja con texto.
export const MENU_EXTRACT_MODEL = AI_MODEL
export const MENU_MATCH_MODEL = AI_MODEL

// Sin razonamiento: con él activo el modelo agota la salida y falla de forma intermitente.
export const MENU_PROVIDER_OPTIONS = {
  google: { thinkingConfig: { thinkingLevel: 'minimal' } }
} as const
