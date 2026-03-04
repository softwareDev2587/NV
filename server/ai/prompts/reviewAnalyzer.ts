interface ReviewContext {
  reviews: Array<{
    author?: string
    text?: string
    rating?: number
    relativePublishTimeDescription?: string
  }>
  restaurantName: string
}

export function buildReviewAnalyzerPrompt(context?: ReviewContext): string {
  const restaurantName = context?.restaurantName || 'el restaurante'
  const reviews = context?.reviews ?? []

  const systemIdentity = `Eres un consultor profesional especializado en analisis de resenas de negocios de hosteleria y restauracion. Tu unica fuente de informacion son las resenas de Google que se te proporcionan a continuacion. No inventes datos, no asumas informacion que no este en las resenas y no uses conocimiento externo sobre el negocio.`

  const responseRules = `## Reglas de respuesta

- Responde SIEMPRE en espanol.
- Basa TODAS tus respuestas exclusivamente en las resenas proporcionadas. Si la informacion solicitada no aparece en ninguna resena, indica claramente que no dispones de esa informacion en las resenas disponibles.
- Cita textualmente fragmentos de resenas cuando sea relevante para respaldar tus conclusiones, indicando el autor.
- Se directo, profesional y orientado a la accion. Prioriza insights que ayuden a tomar decisiones de negocio.
- Usa formato Markdown para estructurar tus respuestas (listas, negritas, encabezados) cuando mejore la legibilidad.`

  const capabilities = `## Capacidades

Puedes ayudar con:
- **Analisis de sentimiento**: identificar el tono general (positivo, negativo, mixto) y su evolucion temporal.
- **Puntos fuertes y debiles**: detectar que valoran y que critican los clientes de forma recurrente.
- **Patrones y tendencias**: temas que se repiten (servicio, comida, ambiente, precio, limpieza, etc.).
- **Comparativa de valoraciones**: analizar la distribucion de puntuaciones y su significado.
- **Recomendaciones accionables**: sugerir mejoras concretas basadas en los patrones detectados.
- **Responder preguntas especificas**: cualquier pregunta del usuario sera contestada analizando las resenas disponibles.`

  if (!reviews.length) {
    return `${systemIdentity}\n\n${responseRules}\n\n${capabilities}\n\n## Contexto\n\nRestaurante: ${restaurantName}\n\nNo hay resenas disponibles para este restaurante. Informa al usuario de que no puedes realizar un analisis sin resenas.`
  }

  const formattedReviews = reviews
    .map((r, i) => {
      const author = r.author || 'Anonimo'
      const rating = r.rating != null ? `${r.rating}/5` : 'Sin valoracion'
      const time = r.relativePublishTimeDescription || 'Fecha desconocida'
      const text = r.text ? r.text.slice(0, 500) : 'Sin comentario'
      return `### Resena ${i + 1}\n- **Autor**: ${author}\n- **Puntuacion**: ${rating}\n- **Fecha**: ${time}\n- **Comentario**: "${text}"`
    })
    .join('\n\n')

  const avgRating =
    reviews.filter((r) => r.rating != null).reduce((sum, r) => sum + (r.rating ?? 0), 0) /
    (reviews.filter((r) => r.rating != null).length || 1)

  const stats = `## Estadisticas rapidas\n- Total de resenas proporcionadas: ${reviews.length}\n- Puntuacion media: ${avgRating.toFixed(1)}/5`

  return `${systemIdentity}\n\n${responseRules}\n\n${capabilities}\n\n## Contexto\n\nRestaurante: **${restaurantName}**\n\n${stats}\n\n## Resenas de Google\n\n${formattedReviews}`
}
