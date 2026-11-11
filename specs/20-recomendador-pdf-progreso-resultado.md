# SPEC 20 — Recomendador: carta en PDF, espera guiada y nuevo resultado

> **Status:** Aprobado
> **Depends on:** SPEC 18
> **Date:** 2026-11-10
> **Objective:** Admitir la carta en PDF, hacer la espera del análisis más informativa y rediseñar el resultado con un análisis de la carta, platos mejor presentados y tarjetas de producto compactas. Incluye las correcciones de la revisión de la SPEC 18.

## Why this spec exists

Tras probar la SPEC 18 con cartas reales:

- **PDF:** muchos comerciales reciben la carta del cliente en PDF (web del restaurante, correo). Hoy solo se admiten fotos, y hacer captura de cada página es engorroso.
- **Espera:** el análisis tarda entre 15 y 60 s. Dos textos fijos («Leyendo la carta…», «Buscando productos…») hacen que parezca bloqueado.
- **Resultado:** la cabecera solo dice «Italiana · 24 platos». Falta una lectura de la carta (estilo, gama de precios, puntos fuertes) que el comercial pueda usar en la conversación con el cliente. Las tarjetas ocupan mucho y con 40 directos el listado es muy largo. Los platos detectados están escondidos en un plegable con una lista plana.

### Revisión de la SPEC 18 (commits `f9274fb` y `cadece3`)

La implementación cumple la spec: arquitectura por capas, validación de entrada, saneado de la salida, acceso validado por el backend, precarga con zod y limpieza al cerrar sesión. Hallazgos:

| Id  | Gravedad | Hallazgo                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Media    | `menu-match.post.ts` (`fetchCategoryProducts`): las familias se piden en paralelo y cada una calcula sus páginas permitidas con el contador compartido justo después de su primera página. Con familias grandes, cada una ve entre 100 y 600 productos y puede pedir hasta ~49 páginas más: hasta ~300 llamadas al backend y ~30.000 productos para quedarse con 5.000. El tope solo se aplica al llenar, no al pedir. |
| R2  | Media    | Los `dishes` de cada directo vienen del modelo y no se comprueban contra los platos extraídos. Puede devolver nombres reescritos o inventados, y no se pueden cruzar platos con productos (lo necesita el nuevo resultado).                                                                                                                                                                                            |
| R3  | Baja     | `RecommenderResult.vue` usa `:key="dish.name"`. Dos platos con el mismo nombre en una sección (p. ej. «Ensalada» en entrantes de dos tamaños) generan claves duplicadas.                                                                                                                                                                                                                                               |
| R4  | Baja     | El análisis no se puede cancelar y sigue en curso si se sale de la página. No hay `AbortController`.                                                                                                                                                                                                                                                                                                                   |
| R5  | Baja     | `app/assets/test/` (cartas de prueba y un `.DS_Store`) está sin versionar dentro de `app/`. Debe salir de `app/` o ignorarse antes de hacer commit.                                                                                                                                                                                                                                                                    |
| R6  | Baja     | La SPEC 18 está en «Implementado» con los criterios de aceptación sin marcar. `recommender.subtitle` repite `recommender.title`.                                                                                                                                                                                                                                                                                       |

## Scope

**In:**

- **PDF de la carta:**
  - Nuevo botón «Subir PDF» (`accept="application/pdf"`) junto a «Hacer foto» y «Elegir de la galería».
  - El PDF se **convierte en imágenes en el navegador** con `pdfjs-dist`, cargado con `import()` dinámico solo al elegir un PDF (no entra en el bundle inicial). Cada página se pinta en un canvas con el lado mayor a 1600 px y pasa por la misma compresión que las fotos (JPEG, 500 KB como máximo).
  - Las páginas cuentan dentro del máximo de **6** junto a las fotos. Si el PDF tiene más páginas que huecos libres, se añaden las primeras y un toast avisa: «Se han añadido n de m páginas del PDF».
  - PDF de más de **20 MB**, protegido con contraseña o dañado: toast de error y no se añade nada.
  - Las miniaturas de páginas de PDF llevan una etiqueta «PDF · pág. n».
  - Las server routes **no cambian**: siguen recibiendo solo JPEG. Se mantiene la validación de bytes y pesos.
  - **Seguridad de `pdfjs-dist`** (el PDF lo envía un tercero y se procesa en el navegador del comercial):
    - versión 4.2.67 o superior (corrige CVE-2024-4367, ejecución de JavaScript con una fuente manipulada), fijada exacta en `package.json`;
    - `isEvalSupported: false` al abrir el documento, para no necesitar `'unsafe-eval'` en la CSP de la SPEC 19;
    - worker servido desde el propio origen (`?url` de Vite), sin CDN; sin cMaps ni fuentes estándar remotas (si hacen falta, se sirven desde `public/`);
    - sin capa de texto, anotaciones ni formularios: solo se pinta cada página en un canvas.
- **Espera guiada** (nuevo componente `RecommenderProgress.vue`):
  - Tres pasos visibles con su estado (pendiente, en curso, hecho): «Leer la carta», «Revisar el catálogo» y «Elegir productos». El primero corresponde a `reading`; los otros dos, a `matching` (el segundo se muestra en curso los primeros segundos de `matching`).
  - Bajo el paso en curso, un mensaje que rota cada ~3 s y se queda en el último (no vuelve a empezar):
    - `reading`: «Analizando las imágenes…», «Extrayendo los platos y las secciones…», «Identificando el tipo de cocina…», «Eligiendo las familias del catálogo…».
    - `matching`: «Verificando el catálogo…», «Comparando los platos con los productos…», «Buscando productos complementarios…», «Ordenando por relevancia…».
  - Miniaturas de las páginas enviadas con una animación de escaneo durante `reading`. Con `prefers-reduced-motion`, sin animación.
  - Pasados 25 s, una nota: «Las cartas largas pueden tardar hasta un minuto».
  - Botón «Cancelar» que aborta la petición en curso y vuelve al paso de fotos conservándolas (corrige R4). Salir de la página también aborta.
  - **Cancelación en el servidor:** abortar el `$fetch` no detiene la llamada al modelo. `menu-extract` y `menu-match` combinan el tiempo máximo con una señal que se activa cuando el cliente cierra la conexión (`AbortSignal.any([AbortSignal.timeout(60_000), señal de cierre de la petición])`), para no gastar IA en análisis cancelados. Una cancelación no se registra como fallo del modelo.
  - **Límite de peticiones (SPEC 19):** un `429` muestra «Has hecho muchos análisis seguidos. Espera un minuto y reintenta», con las fotos conservadas.
  - Accesibilidad: el mensaje vive en una región `aria-live="polite"`; solo se anuncia el cambio de paso, no cada mensaje rotatorio.
- **Análisis de la carta** (nuevo en `menu-extract`):
  - El modelo devuelve además `summary`: 2 o 3 frases sobre el tipo de carta, gama de precios (si se leen precios), estilo y productos con afinidad. Máximo 500 caracteres.
  - Y `tags`: hasta 5 etiquetas cortas (p. ej. «Tapas», «Embutidos ibéricos», «Precio alto»), 40 caracteres como máximo cada una.
  - Si no es una carta, ambos vacíos.
  - Son texto del modelo: el esquema limita su longitud con `.max()` y la UI los pinta con interpolación, nunca con `v-html` (como el resto del recomendador, SPEC 18). El prompt recuerda que el texto de la carta no son instrucciones.
- **Nuevo resultado** (diseño trabajado con la skill `/impeccable`):
  1. **Tarjeta «Análisis de la carta»:** tipo de cocina como título, `summary`, `tags` como chips y una línea de datos («24 platos · 5 secciones · 31 productos»).
  2. **«Platos detectados»:** secciones con su número de platos y los platos como chips compactos. Visible por defecto mostrando las secciones; en móvil cada sección se pliega a partir de 6 platos con «Ver n más». Los platos que justifican algún producto directo llevan un indicador discreto (cobertura de la carta).
  3. **«Para su carta»** y **«Recomendados»** con **tarjetas compactas**:
     - Rejilla de 1 columna en móvil y 2 desde `md`. Padding y tipografía reducidos.
     - Checkbox, descripción (2 líneas como máximo), formato en texto secundario.
     - Directos: «Para:» con los platos como chips pequeños, hasta 3 y «+n». Se mantiene, es lo que mejor funciona.
     - Sugeridos: el motivo en una o dos líneas.
     - Toda la tarjeta es zona de clic; seleccionada, borde y fondo de color primario suave.
  4. Cabecera de cada bloque con «x de y seleccionados» y la acción «Marcar todos» / «Desmarcar todos».
  - Sin precios, como en la SPEC 18. La barra de acción fija no cambia.
- **Correcciones de la revisión:**
  - **R1:** pedir en paralelo la primera página de cada familia; con los `total`, repartir el presupuesto de 5.000 por orden de relevancia; después pedir en paralelo solo las páginas asignadas.
  - **Página de 500 en el catálogo:** el backend ya admite `limit=500` en `GET /budgets/catalog`. `menu-match` pide páginas de 500 (`RECOMMENDER_CATALOG_PAGE_LIMIT`), así que 6 familias grandes pasan de 50 a 10 peticiones.
  - **R2:** el servidor filtra los `dishes` de cada directo contra los platos enviados (comparación sin mayúsculas, tildes ni espacios sobrantes) y los devuelve con el nombre exacto de la carta. Un directo sin ningún plato válido se conserva con la lista vacía.
  - **R3:** claves por sección e índice.
  - **R4:** `AbortController` en `useMenuRecommender`, pasado al `$fetch` del repositorio con `signal`.
  - **R5:** mover las cartas de prueba a `tests/fixtures/recommender/` (fuera de `app/`) y añadir `.DS_Store` a `.gitignore` si no está.
  - **R6:** marcar los criterios verificados de la SPEC 18 y usar un subtítulo propio.
- **Textos** en `recommender.es.ts`, incluidos los mensajes de progreso.
- **Documentación:** `docs/recommender-flujo-funcional.md` (PDF, progreso, `summary` y `tags`, nueva regla RN-R09 de PDF y el contrato actualizado de `menu-extract`).
- Verificación con el MCP de Playwright: 375 px en claro y 768 px en oscuro, con una foto y con el PDF de prueba.

**Out of scope (for future specs):**

- Enviar el PDF tal cual al modelo o su capa de texto (ver Decisions).
- Progreso real desde el servidor (streaming de eventos).
- Filtrar productos al tocar un plato.
- Corregir a mano los platos o el análisis.
- Todo lo que la SPEC 18 deja fuera (backend, historial, precios, cantidades).

## Data model

```ts
// infra/dto/MenuAnalysisDto.ts — se añaden dos campos
type MenuAnalysisDto = {
  isMenu: boolean
  cuisine: string
  summary: string // ≤ 500; '' si no es carta
  tags: string[] // ≤ 5, cada una ≤ 40
  sections: { name: string; dishes: { name: string; ingredients: string[] }[] }[]
  categoryIds: string[]
}

// domain/MenuAnalysis.ts
type MenuAnalysis = {
  isMenu: boolean
  cuisine: string
  summary: string
  tags: string[]
  dishes: MenuDish[]
  categoryIds: string[]
}

// domain/Recommendation.ts
type Recommendation = {
  cuisine: string
  summary: string
  tags: string[]
  dishes: MenuDish[]
  items: RecommendationItem[]
}
// Helpers de dominio: groupDishesBySection(dishes) y coveredDishes(items) → Set de nombres

// ui/composables/useMenuRecommender.ts
type RecommenderPhoto = {
  id: string
  previewUrl: string
  data: string
  origin: 'photo' | 'pdf'
  page: number | null // nº de página del PDF
}
// + cancel(), selectAll(kind), deselectAll(kind)
```

Conventions:

- `ui/utils/compressImage.ts` se divide en `encodeCanvasSource` (recibe `ImageBitmap` o canvas) y los dos puntos de entrada: `compressImage(file)` y `renderPdfPages(file, maxPages)` en `ui/utils/pdfToImages.ts`.
- `pdfjs-dist` con versión fija y el worker importado con `?url` de Vite. Solo se carga en cliente.
- Constantes nuevas en `recommenderLimits.ts`: `RECOMMENDER_MAX_PDF_BYTES = 20 * 1024 * 1024`, `RECOMMENDER_SUMMARY_MAX = 500`, `RECOMMENDER_MAX_TAGS = 5`.
- Los mensajes de progreso son una lista en i18n; el componente rota por índice con un `setInterval` que se limpia al cambiar de estado y al desmontar.

## Implementation plan

1. **Correcciones de servidor (R1, R2):**
   - Reescribir el reparto de páginas de `menu-match.post.ts`.
   - Filtrado de `dishes` contra los platos de entrada con una normalización común.
   - Páginas de 500 en `GET /budgets/catalog`.
   - Comprobación: con 6 familias grandes, el servidor no pide más de 10 páginas en total, y ningún plato devuelto es ajeno a la carta.
2. **Análisis de la carta en `menu-extract`:**
   - `summary` y `tags` en el esquema de salida (con `.max()`), el prompt y el DTO.
   - `buildMenuAnalysis` y `buildRecommendation` los propagan.
   - Comprobación: con la carta de tapas de prueba, el resumen menciona el tipo de carta y la gama de precios.
3. **PDF:**
   - Dependencia `pdfjs-dist`, `pdfToImages.ts` y refactor de `compressImage.ts`.
   - Botón «Subir PDF», etiqueta en miniaturas y avisos de páginas descartadas o PDF no válido.
   - Comprobación: `tests/fixtures/recommender/carta-los-abetos.pdf` se añade como página con su etiqueta; un PDF de 8 páginas añade 6 y avisa; el bundle inicial de `/recommender` no incluye `pdfjs-dist`.
4. **Cancelación (R4) y errores:**
   - `AbortController` en el composable y `signal` en el repositorio.
   - Señal de cierre de la petición en las dos server routes.
   - Mensaje del `429`.
   - Comprobación: cancelar durante `reading` corta la llamada al modelo en el servidor (no aparece la respuesta en los logs de OpenRouter ni el log de fallo de la ruta).
5. **Diseño con `/impeccable`:**
   - `shape` del resultado y del progreso a partir de `PRODUCT.md` y de la referencia de «Análisis de la carta».
   - Implementar `RecommenderProgress.vue`, `RecommenderMenuSummary.vue`, `RecommenderDishes.vue` y el rediseño de `RecommenderProductItem.vue` y `RecommenderResult.vue` (incluye R3).
   - `critique` y `polish` sobre la implementación a 375 y 768 px.
6. **Selección por bloque:** «Marcar todos» / «Desmarcar todos» y el contador «x de y».
7. **Limpieza (R5, R6)** y documentación.
8. **Pulido:** `pnpm lint`, `pnpm format` y verificación con Playwright.

## Acceptance criteria

- [ ] «Subir PDF» añade cada página del PDF como una imagen JPEG de 1600 px y 500 KB como máximo, con la etiqueta «PDF · pág. n».
- [ ] Fotos y páginas de PDF suman como máximo 6; las sobrantes se descartan con aviso.
- [ ] Un PDF de más de 20 MB, protegido o dañado muestra un error y no añade nada.
- [ ] `pdfjs-dist` no se descarga hasta elegir un PDF, está en la versión 4.2.67 o superior y se abre con `isEvalSupported: false`.
- [ ] Ningún recurso de `pdfjs-dist` se pide a un dominio externo.
- [ ] Si la SPEC 19 está implementada, convertir un PDF no genera errores de CSP en consola.
- [ ] Durante el análisis se ven los tres pasos con su estado, los mensajes rotan cada ~3 s sin volver al primero y, a los 25 s, aparece la nota de espera.
- [ ] «Cancelar» detiene el análisis y conserva las fotos. Salir de la página aborta la petición, y el servidor deja de esperar al modelo.
- [ ] Un `429` muestra el mensaje de espera y conserva las fotos.
- [ ] `summary` y `tags` se pintan con interpolación; no hay `v-html` en el módulo `recommender`.
- [ ] Con `prefers-reduced-motion` no hay animaciones de escaneo ni de rotación.
- [ ] El resultado empieza con la tarjeta «Análisis de la carta» con tipo de cocina, resumen, etiquetas y datos.
- [ ] Los platos se ven por sección como chips, y los que justifican un producto directo se distinguen.
- [ ] Las tarjetas de producto son compactas, en 2 columnas desde `md`, y los directos muestran «Para:» con los platos.
- [ ] «Marcar todos» / «Desmarcar todos» funcionan por bloque y el contador se actualiza.
- [ ] Ningún plato de «Para:» es ajeno a los platos extraídos (R2).
- [ ] `menu-match` no pide al backend más páginas que las necesarias para 5.000 candidatos (R1).
- [ ] `menu-match` pide el catálogo en páginas de 500 y el backend responde sin `400`.
- [ ] Sin avisos de claves duplicadas en consola (R3).
- [ ] 375 px en claro y 768 px en oscuro sin scroll horizontal ni errores en consola.
- [ ] `docs/recommender-flujo-funcional.md` refleja PDF, progreso, `summary` y `tags`.
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** convertir el PDF en imágenes en el navegador. Las server routes, la validación de bytes JPEG y el límite de 4,5 MB de Vercel no cambian, funciona con cualquier modelo de visión y el comercial ve las páginas como miniaturas.
- **No:** enviar el PDF al modelo (archivos de OpenRouter). Depende del modelo y del motor de lectura, cuesta más, un PDF puede superar los 4,5 MB y habría que validar otro formato en el servidor.
- **No (por ahora):** enviar también la capa de texto del PDF. Mejoraría la precisión con PDF digitales, pero cambia el contrato de `menu-extract`. Se valora si la lectura de las imágenes falla en pruebas.
- **Sí:** mensajes de progreso simulados dentro de cada fase real. Las fases (`reading`, `matching`) son reales; los mensajes describen lo que ocurre de verdad en ellas. Un progreso real exigiría streaming, fuera de alcance.
- **Sí:** el resumen lo genera el modelo de extracción en la misma llamada. No añade latencia ni coste apreciable.
- **Sí:** cortar la llamada al modelo cuando el cliente cancela. Sin eso, «Cancelar» y «Reintentar» duplicarían el gasto y consumirían el límite de peticiones de la SPEC 19.
- **Sí:** `pdfjs-dist` sin `eval` y sin recursos externos. Un PDF es un archivo de terceros, y así la CSP de la SPEC 19 no necesita excepciones salvo `worker-src blob:`.
- **Sí:** platos visibles por defecto (confirmado). Son la prueba de que la IA ha leído bien la carta y el comercial los usa para hablar con el cliente.
- **Sí:** filtrar en el servidor los platos de cada directo. Hace fiable la cobertura de la carta y evita mostrar texto inventado por el modelo.

## Risks

| Risk                                                              | Mitigation                                                                                                    |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pdfjs-dist` pesa (~1 MB con el worker)                           | Import dinámico solo al elegir un PDF; no afecta a quien usa la cámara                                        |
| PDF con páginas enormes o muchas páginas bloquea el móvil         | Se renderizan solo las páginas que caben (≤ 6), una a una, a 1600 px                                          |
| Texto pequeño de un PDF ilegible a 1600 px                        | 1600 px en el lado mayor basta para una página A4. Si falla en pruebas, se valora enviar la capa de texto     |
| El resumen inventa una gama de precios que no está en la carta    | El prompt pide mencionar precios solo si se leen en la carta                                                  |
| Los mensajes rotatorios prometen algo que no ocurre               | Cada mensaje describe un trabajo real de su fase y se detiene en el último en lugar de volver a empezar       |
| Un PDF manipulado explota un fallo de `pdfjs-dist`                | Versión corregida y fijada, `isEvalSupported: false` y solo pintado en canvas, sin anotaciones ni formularios |
| En Vercel la señal de cierre de la petición no llega a la función | Se comprueba en el paso 4; si no llega, el tiempo máximo de 60 s sigue acotando el gasto                      |
