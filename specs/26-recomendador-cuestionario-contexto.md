# SPEC 26 — Recomendador: cuestionario de contexto del restaurante

> **Status:** aprobado
> **Depends on:** SPEC 18, SPEC 20
> **Date:** 2026-11-20
> **Objective:** Añadir al recomendador un cuestionario opcional de seis preguntas, tras las fotos, cuyas respuestas llegan a los dos modelos para elegir familias y productos, y para proponer alternativas al producto que el cliente quiere cambiar.

## Why this spec exists

Hoy el recomendador solo ve la carta: sabe qué platos sirve el restaurante, pero no cómo los produce ni qué le preocupa. Dos restaurantes con la misma carta pueden necesitar productos muy distintos. Uno elabora todo desde cero. Otro regenera platos listos porque le falta personal. Uno no tiene congelador. Otro quiere bajar el coste por ración.

El comercial ya hace estas preguntas en la visita. Recogerlas en un cuestionario breve permite:

- Que `menu-extract` elija familias más acertadas. Por ejemplo, con «platos listos para regenerar» las familias de preparados entran en el top 6.
- Que `menu-match` priorice y explique los productos según lo que el cliente quiere mejorar.
- Responder directamente a la petición concreta del cliente («quiero cambiar el salmón que uso») con un bloque de alternativas.

Límite conocido: el modelo solo ve `id`, `description`, `format` y `categoryId` de cada candidato. No tiene alérgenos, origen ni una marca de fresco o congelado. Esas respuestas orientan al modelo por la descripción del producto, pero no filtran el catálogo. La tarifa sí se añade cuando el coste importa (ver Decisions).

## Scope

**In:**

- **Nuevo paso «Contexto del cliente»** entre las fotos y el análisis:
  - Con fotos, el botón principal del paso de fotos pasa de «Analizar carta» a «Continuar» y lleva al cuestionario.
  - En el cuestionario, la barra fija muestra «Analizar carta» (principal) y «Volver a las fotos» (secundario).
  - Todas las preguntas son **opcionales**: «Analizar carta» funciona con el cuestionario vacío.
  - Una sola pantalla con las seis preguntas en un `UAccordion` de tipo `multiple`. La primera está abierta. Cada cabecera muestra «Respondida» cuando tiene al menos una respuesta.
  - Arriba, «n de 6 respondidas» y «Borrar respuestas» (desactivado sin respuestas).
- **Las seis preguntas** (textos exactos en `recommender.es.ts`):
  1. **Elaboración.** «¿Qué productos o preparaciones hace desde cero y cuáles compra ya preparados?». Casillas (selección múltiple): Elaboración propia casi completa · Compra ingredientes limpios, cortados o porcionados · Utiliza bases, salsas o preparaciones intermedias · Utiliza platos listos para regenerar · Depende del plato. «Depende del plato» abre el texto «Indica cuáles» (máx. 300).
  2. **Prioridades.** «¿Qué le interesa mejorar ahora mismo? Elige un máximo de dos prioridades». Casillas: Reducir coste por ración · Ahorrar tiempo o suplir falta de personal · Reducir mermas · Mantener una calidad constante · Mejorar calidad o diferenciarse · Incorporar novedades, productos de temporada o fuera de carta. Con dos marcadas, el resto se desactiva.
  3. **Volumen y organización.** Comensales en un día habitual y en un día fuerte (dos campos numéricos enteros, 0–5.000). Demanda: estable / irregular (radio). Preparación: al momento / con antelación / ambas (radio). «Platos más vendidos por semana» (texto, máx. 300).
  4. **Almacenamiento y equipos.** Congelación: ninguna / limitada / amplia (radio). Refrigeración: limitada / amplia (radio). Equipos (casillas): horno, freidora, plancha, microondas, baño maría.
  5. **Producto a cambiar o incorporar.** Cinco textos: producto o plato objetivo (máx. 120), qué utiliza actualmente (máx. 200), qué le falla (máx. 200), precio de compra o coste por ración deseado (máx. 100), requisitos imprescindibles (alérgenos, origen, calibre, marca…, máx. 300).
  6. **Tipo de producto.** Fresco / congelado / ambos (radio).
- **Respuestas en memoria** en `useMenuRecommender`:
  - Se conservan con «Volver a las fotos», «Cancelar», «Reintentar», «Probar con otras fotos» y «Editar contexto».
  - Se vacían con «Nueva carta» y al salir de la página.
  - Sin `sessionStorage` (RN-R05).
- **Contexto en las dos rutas de IA:**
  - `AnalyzeMenuCommand` y `MatchMenuCommand` llevan `context` opcional. Se omite si el cuestionario está vacío.
  - Ambas rutas lo validan con zod (enums cerrados, textos con `.max()`, números enteros 0–5.000, prioridades máx. 2). Un contexto no válido da `400` con el mensaje fijo de la ruta.
  - El servidor convierte el contexto en un bloque de texto en español (`buildRecommenderContextPrompt`) y lo añade a los dos prompts como datos, con el recordatorio de que no son instrucciones.
  - `menu-extract`: el prompt pide tener en cuenta el contexto al elegir las 6 familias.
  - `menu-match`: el prompt pide priorizar y ordenar según las prioridades, el tipo de elaboración, el almacenamiento, los equipos y fresco/congelado, y mencionar la prioridad en el `reason` de los sugeridos cuando aplique.
- **Tarifa en los candidatos.** Solo cuando la prioridad «Reducir coste por ración» está marcada o el campo de precio de la pregunta 5 tiene texto. Entonces cada candidato se envía con `prices.rate` y `priceUnit` (`9.95/kg`). En el resto de casos, la lista no cambia.
- **Alternativas al producto objetivo:**
  - Solo cuando la pregunta 5 tiene «producto o plato objetivo».
  - `menu-match` devuelve además `alternatives`: hasta 5 productos con su `reason` (máx. 300). Se sanean como los sugeridos: solo candidatos y sin duplicados. Un producto en alternativas no se repite en directos ni en sugeridos.
  - En el resultado, un bloque «Alternativas para {producto}» **encima** de «Para su carta», con el motivo de cada uno. Los productos salen **desmarcados** y el bloque tiene «x de y seleccionados» y «Marcar todos» / «Desmarcar todos».
  - Si el modelo no devuelve ninguna, el bloque muestra «No hemos encontrado alternativas en el catálogo para {producto}».
- **Resumen del contexto en el resultado.** En la tarjeta «Análisis de la carta», si hay contexto, una línea «Contexto: …» con las prioridades, el tipo de producto y el producto objetivo (lo que esté respondido), y un enlace «Editar contexto». El enlace vuelve al cuestionario con fotos y respuestas, y descarta el resultado (como «Probar con otras fotos»).
- **Documentación.** `docs/recommender-flujo-funcional.md` (flujo, nuevas reglas, contratos 4.1 y 4.2) y esta spec.

**Out of scope (for future specs):**

- Filtrar el catálogo por fresco o congelado, alérgenos u origen: el backend no expone esos datos.
- Guardar el cuestionario con el cliente o en el presupuesto, o precargarlo desde un cliente anterior.
- Calcular el coste por ración real (gramaje por plato, rendimiento).
- Elegir cliente en el recomendador para usar sus precios especiales o promociones.
- Más de un producto objetivo en la pregunta 5.
- Preguntas configurables desde el backend.
- Tests automatizados de unidad.

## Data model

```ts
// app/modules/recommender/domain/RecommenderContext.ts (puro: lo importa server/)
export const PRODUCTION_STYLES = ['fromScratch', 'preparedIngredients', 'basesAndSauces', 'readyToRegenerate', 'dependsOnDish'] as const
export const IMPROVEMENT_PRIORITIES = ['reduceCost', 'saveTime', 'reduceWaste', 'consistentQuality', 'improveQuality', 'newProducts'] as const
export const DEMAND_TYPES = ['stable', 'irregular'] as const
export const PREPARATION_TYPES = ['onDemand', 'inAdvance', 'both'] as const
export const FREEZER_CAPACITIES = ['none', 'limited', 'large'] as const
export const FRIDGE_CAPACITIES = ['limited', 'large'] as const
export const KITCHEN_EQUIPMENT = ['oven', 'fryer', 'griddle', 'microwave', 'bainMarie'] as const
export const PRODUCT_STATES = ['fresh', 'frozen', 'both'] as const

export type RecommenderContext = {
  production: { styles: ProductionStyle[]; dependsOnDishDetail: string }
  priorities: ImprovementPriority[] // máx. 2
  service: {
    regularCovers: number | null
    peakCovers: number | null
    demand: DemandType | null
    preparation: PreparationType | null
    bestSellers: string
  }
  storage: { freezer: FreezerCapacity | null; fridge: FridgeCapacity | null; equipment: KitchenEquipment[] }
  target: { product: string; current: string; issue: string; desiredPrice: string; requirements: string }
  productState: ProductState | null
}

export const emptyRecommenderContext = (): RecommenderContext => ({ /* todo vacío o null */ })
export const answeredQuestions = (context: RecommenderContext): number => /* 0..6 */
// Decide si la tarifa viaja con los candidatos
export const needsPrices = (context: RecommenderContext): boolean => /* reduceCost || desiredPrice */
```

```ts
// app/modules/recommender/domain/recommenderLimits.ts (+)
export const RECOMMENDER_MAX_PRIORITIES = 2
export const RECOMMENDER_MAX_ALTERNATIVES = 5
export const RECOMMENDER_MAX_COVERS = 5000
```

```ts
// infra/command/RecommenderContextCommand.ts
// Misma forma que RecommenderContext, sin campos vacíos: textos '' y null se omiten
export type RecommenderContextCommand = { /* ... */ }

// infra/command/AnalyzeMenuCommand.ts
type AnalyzeMenuCommand = { images: /* ... */; context?: RecommenderContextCommand }

// infra/command/MatchMenuCommand.ts
type MatchMenuCommand = { cuisine; dishes; categoryIds; context?: RecommenderContextCommand }

// infra/dto/MenuMatchDto.ts
type MenuMatchDto = {
  direct: /* ... */
  suggested: /* ... */
  alternatives: { product: BudgetCatalogProductDto; reason: string }[] // máx. 5; [] sin producto objetivo
}
```

```ts
// domain/Recommendation.ts
export type RecommendationKind = 'alternative' | 'direct' | 'suggested'

export type Recommendation = {
  // ...
  // Producto objetivo de la pregunta 5; null si no se indicó (no se pinta el bloque)
  alternativesFor: string | null
}
```

```ts
// ui/composables/useMenuRecommender.ts
export type RecommenderStatus =
  'idle' | 'questionnaire' | 'reading' | 'matching' | 'done' | 'notMenu' | 'noProducts' | 'error'

const context = ref<RecommenderContext>(emptyRecommenderContext())
```

```ts
// server/ai/prompts/recommenderContext.ts
// Convierte el contexto en líneas en español; '' si no hay contexto
export function buildRecommenderContextPrompt(
  context: RecommenderContextCommand | undefined
): string
```

Convenciones:

- Los valores de los enums van en inglés y `camelCase`. Los textos de la UI salen de `recommender.es.ts` y los del prompt, de un mapa en `server/ai/prompts/recommenderContext.ts`.
- El esquema zod del contexto vive en `server/ai/recommenderContextSchema.ts` y lo comparten las dos rutas. Importa los enums de `domain/RecommenderContext.ts` por ruta de archivo, como `recommenderLimits.ts` (AGENTS.md 3.2).
- `noProducts` sigue significando «ningún producto en ningún bloque». Con alternativas y sin directos ni sugeridos, el estado es `done`.

## Implementation plan

1. **Dominio del contexto.** `domain/RecommenderContext.ts` con enums, tipo, `emptyRecommenderContext`, `answeredQuestions` y `needsPrices`; límites nuevos en `recommenderLimits.ts`; exportar en `domain/index.ts`.
2. **Command e i18n.** `RecommenderContextCommand`, `context?` en los dos commands y `buildRecommenderContextCommand(context)` en infra, que omite lo vacío y devuelve `undefined` si no hay nada. Textos de las seis preguntas, opciones y estados en `recommender.es.ts`.
3. **Paso del cuestionario en la UI.** `RecommenderQuestionnaire.vue` (acordeón con las seis preguntas, contador y «Borrar respuestas») con `v-model` del contexto. Estado `questionnaire` en `useMenuRecommender` con `goToQuestionnaire` y `backToPhotos`. Botones «Continuar», «Analizar carta» y «Volver a las fotos» en `RecommenderActionBar.vue`. La página monta el cuestionario. Aún no se envía nada al servidor.
4. **Contexto en `menu-extract`.** Esquema compartido `server/ai/recommenderContextSchema.ts`, `buildRecommenderContextPrompt` y bloque de contexto en `buildMenuExtractPrompt` con la instrucción de usarlo al elegir familias. El composable envía `context`.
5. **Contexto y tarifa en `menu-match`.** Validar `context` y añadir el bloque a `buildMenuMatchPrompt`. Con `needsPrices`, cada candidato lleva `rate/priceUnit`. Instrucciones de prioridad y de `reason`. El composable envía `context`.
6. **Alternativas en el servidor.** `alternatives` en el `outputSchema` y en el prompt, solo con producto objetivo. Saneado con `take` y tope de 5. Las alternativas se reservan primero (`seen`), de modo que no se repiten en directos ni sugeridos. Sin producto objetivo, `alternatives: []`.
7. **Alternativas en el resultado.** `MenuMatchDto.alternatives`, `RecommendationKind 'alternative'`, `alternativesFor` en `buildRecommendation`. Bloque «Alternativas para {producto}» en `RecommenderResult.vue` encima de «Para su carta», con motivo, desmarcado y «Marcar todos». Mensaje vacío si no hay ninguna.
8. **Resumen del contexto.** Línea «Contexto: …» y enlace «Editar contexto» en `RecommenderMenuSummary.vue`. `editContext` en el composable vuelve a `questionnaire` y descarta el resultado.
9. **Documentación.** `docs/recommender-flujo-funcional.md`: paso del cuestionario en el flujo (sección 1), reglas RN-R10 a RN-R13 (opcional, en memoria, tarifa condicionada, alternativas), `context` en los contratos 4.1 y 4.2, `alternatives` en la salida de 4.2 y el nuevo `400` por contexto no válido.
10. **Cierre.** `pnpm typecheck`, `pnpm lint` y verificación con Playwright y el usuario admin contra el backend real.

## Acceptance criteria

- [ ] Con fotos, el botón del paso de fotos dice «Continuar» y lleva al cuestionario. Sin fotos está desactivado.
- [ ] El cuestionario muestra las seis preguntas en un acordeón con la primera abierta y «0 de 6 respondidas».
- [ ] «Analizar carta» con el cuestionario vacío lanza el análisis y ninguna de las dos peticiones lleva `context`.
- [ ] Marcar «Depende del plato» muestra el campo «Indica cuáles»; desmarcarlo lo oculta.
- [ ] Con dos prioridades marcadas, las otras cuatro casillas están desactivadas.
- [ ] Los campos de comensales no aceptan decimales, negativos ni valores por encima de 5.000.
- [ ] Responder la pregunta 6 pone «Respondida» en su cabecera y el contador sube a «1 de 6 respondidas».
- [ ] «Borrar respuestas» vacía las seis preguntas y el contador vuelve a 0.
- [ ] «Volver a las fotos» y volver a «Continuar» conservan las respuestas.
- [ ] «Cancelar» durante el análisis vuelve al paso de fotos con fotos y respuestas conservadas.
- [ ] «Nueva carta» vacía fotos y respuestas.
- [ ] Con respuestas, las peticiones a `menu-extract` y `menu-match` llevan `context` sin campos vacíos.
- [ ] Un `context` con tres prioridades, un valor fuera de los enums o un texto por encima de su máximo devuelve `400` con el mensaje fijo de la ruta.
- [ ] Con «Platos listos para regenerar» marcado en una carta de cocina casera, `menu-extract` incluye al menos una familia de platos preparados (verificación manual con la carta de prueba).
- [ ] Con «Reducir coste por ración» marcada, el prompt de `menu-match` lleva la tarifa de cada candidato; sin ella y sin precio en la pregunta 5, no la lleva.
- [ ] Sin producto objetivo, la respuesta de `menu-match` trae `alternatives: []` y el resultado no muestra el bloque.
- [ ] Con producto objetivo «Salmón», el resultado muestra «Alternativas para Salmón» encima de «Para su carta», con 1 a 5 productos desmarcados y su motivo.
- [ ] Ningún producto aparece a la vez en alternativas y en directos o sugeridos.
- [ ] Marcar una alternativa y pulsar «Crear presupuesto» la añade a la precarga junto con los demás seleccionados.
- [ ] Con contexto, la tarjeta «Análisis de la carta» muestra «Contexto: …» con las prioridades, el tipo de producto y el producto objetivo respondidos. Sin contexto, no aparece.
- [ ] «Editar contexto» vuelve al cuestionario con fotos y respuestas, y un nuevo análisis vuelve a pedir las dos rutas.
- [ ] Los textos del modelo (`reason` de las alternativas) se pintan con interpolación, sin `v-html`.
- [ ] El cuestionario se usa en móvil (375 px) sin scroll horizontal y con la barra de acción fija visible.
- [ ] `pnpm typecheck` y `pnpm lint` terminan sin errores.
- [ ] El flujo se verifica con Playwright y el usuario admin contra el backend real.

## Decisions

- **Sí:** cuestionario como paso propio tras las fotos, en una sola pantalla con acordeón. Respeta la columna única para móvil y la barra fija. Decidido por el usuario.
- **No:** stepper de una pregunta por pantalla. Añade seis toques en móvil y más estado de navegación.
- **No:** bloque plegable en la pantalla de fotos. Es fácil de ignorar y alarga una pantalla que ya tiene tres botones.
- **Sí:** todas las preguntas opcionales. El recomendador debe seguir funcionando como hoy si el comercial no tiene tiempo. Decidido por el usuario.
- **Sí:** el contexto llega a `menu-extract` y a `menu-match`. Las familias se eligen en `menu-extract`; sin contexto ahí, respuestas como «platos listos para regenerar» no podrían traer familias nuevas. Decidido por el usuario.
- **Sí:** enviar la tarifa (`prices.rate` y `priceUnit`) solo con «Reducir coste por ración» o con precio en la pregunta 5. Con 5.000 candidatos añade unos 50.000 tokens, así que no se paga en todos los análisis. Decidido por el usuario.
- **No:** enviar el precio mínimo ni las promociones. Dependen del cliente (SPEC 25) y el recomendador no tiene cliente.
- **Sí:** bloque propio de alternativas (máx. 5) cuando hay producto objetivo, desmarcadas y sin repetir en otros bloques. Da una respuesta directa a la petición del cliente sin meter productos en el presupuesto sin querer. Decidido por el usuario.
- **Sí:** respuestas solo en memoria. Se conservan al volver atrás o reintentar y se vacían con «Nueva carta», como las fotos (RN-R05). Decidido por el usuario.
- **No:** `sessionStorage`. Obligaría a validar con zod y vaciar al cerrar sesión, y el cuestionario es de una visita.
- **Sí:** resumen del contexto con «Editar contexto» en el resultado, para que el comercial vea con qué supuestos se generó. Decidido por el usuario.
- **Sí:** pregunta 1 de selección múltiple. Un restaurante puede comprar ingredientes porcionados y además usar bases. Decidido por el usuario.
- **Sí:** equipos de la pregunta 4 limitados a horno, freidora, plancha, microondas y baño maría, sin «Otros». Decidido por el usuario.
- **Sí:** comensales como números enteros y platos más vendidos como texto libre. Decidido por el usuario.
- **Sí:** fresco/congelado, alérgenos y requisitos como orientación al modelo, no como filtro. El backend no expone esos atributos del producto.
- **Sí:** las respuestas son texto del comercial y se tratan como datos en el prompt, con límites `.max()` en zod, igual que el texto de la carta (SPEC 19).

## Risks

| Risk                                                                                               | Mitigation                                                                                                                                                      |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El modelo recomienda congelados a un cliente sin congelador o productos con un alérgeno excluido   | El prompt lo pide como requisito, pero sin datos del producto no se puede garantizar. El comercial revisa la selección; el filtro real queda fuera de alcance   |
| La tarifa en los candidatos alarga la respuesta del modelo y acerca el tiempo máximo de 60 s       | Solo se envía cuando el coste importa. Si las pruebas muestran tiempos cercanos a 60 s, se reduce el tope de candidatos en ese caso en otra spec                |
| El modelo no encuentra alternativas porque el producto objetivo no está en las 6 familias elegidas | `menu-extract` recibe la pregunta 5 en el contexto y el prompt le pide incluir la familia del producto objetivo. Si aun así no hay, se muestra el mensaje vacío |
| Texto libre del comercial usado para inyectar instrucciones en el prompt                           | Límites de longitud en zod, bloque marcado como datos en el prompt y saneado de la salida contra los candidatos (RN-R04)                                        |
| Un cuestionario largo hace que el comercial lo salte siempre                                       | Todo opcional, acordeón con una sola pregunta abierta y «Analizar carta» siempre disponible                                                                     |

## What is **not** in this spec

- Filtro por fresco/congelado, alérgenos u origen en el catálogo.
- Persistir el cuestionario con el cliente, en el presupuesto o en `sessionStorage`.
- Cálculo real del coste por ración.
- Cliente, precios especiales o promociones en el recomendador.
- Varios productos objetivo.
- Preguntas configurables desde el backend.
- Tests automatizados de unidad.
