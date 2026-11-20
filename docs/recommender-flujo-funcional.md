# Documento funcional — Recomendador de productos a partir de la carta (recommender)

El comercial fotografía la carta de un restaurante (o sube su PDF), la IA propone los productos del catálogo que encajan con sus platos y otros complementarios, y los seleccionados se precargan como líneas en `/budgets/new`.

> Todo se hace en el frontal, sin cambios en el backend. La IA corre en server routes de Nuxt (`server/api/ai/*`). Si este documento y `budgets-endpoints.md` discrepan en el contrato de `GET /budgets/catalog`, manda `budgets-endpoints.md`.

## 1. Propósito y flujo

Ruta `/recommender` (roles `admin` y `commercial`; entrada «Recomendador» en el menú lateral, tras «Presupuestos»). Pensada para móvil y tablet: una columna, botones grandes y barra de acción fija abajo.

1. **Fotos y PDF.** «Hacer foto» (cámara), «Elegir de la galería» y «Subir PDF». Máximo 6 imágenes entre fotos y páginas. Cada foto se redimensiona en el navegador a 1600 px en el lado mayor y se pasa a JPEG con calidad 0,8; si pesa más de 500 KB se repite con calidad 0,6 y, si aún pesa más, a 1280 px (`encodeCanvasSource`). Cada página de un PDF se pinta en un canvas a 1600 px y pasa por la misma compresión (ver RN-R09); su miniatura lleva la etiqueta «PDF · pág. n».
2. **Contexto del cliente** (SPEC 26). Con fotos, «Continuar» lleva a un cuestionario opcional de seis preguntas en un acordeón (`RecommenderQuestionnaire.vue`), con «n de 6 respondidas» y «Borrar respuestas». La barra fija muestra «Analizar carta» y «Volver a las fotos». Ver 1.2.
3. **Análisis**, en dos peticiones que orquesta `useMenuRecommender`:
   1. `POST /api/ai/menu-extract`: lee las imágenes, analiza la carta (`summary`, `tags`) y elige hasta 6 familias del catálogo.
   2. `POST /api/ai/menu-match`: casa los platos con los productos de esas familias.
4. **Resultado.** Tarjeta «Análisis de la carta» (tipo de cocina, resumen, etiquetas, la línea «n platos · n secciones · n productos» y, si hay respuestas, «Contexto: …» con «Editar contexto»), «Alternativas para {producto}» (solo con producto objetivo; desmarcadas, con motivo), «Platos detectados» (visibles por defecto, como chips por sección; los que justifican algún directo llevan un punto de color), «Para su carta» (directos, marcados) y «Recomendados» (sugeridos, desmarcados). Tarjetas compactas en 1 columna en móvil y 2 desde `md`; cada bloque muestra «x de y seleccionados» y «Marcar todos» / «Desmarcar todos». Sin precios.
5. **Crear presupuesto (n).** Guarda los marcados en la precarga y navega a `/budgets/new?from=recommender`.

Estados vacíos: «No se ha reconocido ninguna carta» (conserva las fotos), «No hemos encontrado productos del catálogo para esta carta» y un error con «Reintentar» que repite el análisis con las mismas fotos.

### 1.1 Espera guiada y cancelación

`RecommenderProgress.vue` muestra tres pasos con su estado (pendiente, en curso, hecho): «Leer la carta» (fase `reading`), «Revisar el catálogo» y «Elegir productos» (fase `matching`; el segundo va en curso los primeros 4 s). Las fases son reales; los mensajes bajo el paso en curso son simulados y describen trabajo real de esa fase:

- `reading`: «Analizando las imágenes…», «Extrayendo los platos y las secciones…», «Identificando el tipo de cocina…», «Eligiendo las familias del catálogo…».
- `matching`: «Verificando el catálogo…», «Comparando los platos con los productos…», «Buscando productos complementarios…», «Ordenando por relevancia…».

Rotan cada 3 s y se quedan en el último. Durante `reading` las miniaturas llevan un barrido de escaneo; con `prefers-reduced-motion` no hay barrido ni giro del indicador. A los 25 s aparece «Las cartas largas pueden tardar hasta un minuto». Solo el cambio de paso se anuncia (`aria-live="polite"`).

«Cancelar» (en la barra fija) aborta la petición con un `AbortController` y vuelve al paso de fotos conservándolas. Salir de la página también aborta. En el servidor, las dos rutas combinan el tiempo máximo con una señal que se activa al cerrarse la conexión del cliente (`modelAbortSignal` de `server/utils/aiRoute.ts`: `AbortSignal.any([AbortSignal.timeout(60_000), señal de cierre])`), así que se deja de esperar al modelo; una cancelación no se registra como fallo del modelo.

Un `429` muestra «Has hecho muchos análisis seguidos. Espera un minuto y reintenta» y conserva las fotos.

### 1.2 Cuestionario de contexto

Seis preguntas, todas opcionales:

1. **Elaboración** (casillas): elaboración propia casi completa, ingredientes limpios/cortados/porcionados, bases y salsas, platos listos para regenerar, depende del plato (abre «Indica cuáles», máx. 300).
2. **Prioridades** (casillas, máx. 2): reducir coste por ración, ahorrar tiempo o suplir personal, reducir mermas, calidad constante, mejorar calidad o diferenciarse, novedades/temporada/fuera de carta. Con dos marcadas, el resto se desactiva.
3. **Volumen y organización**: comensales en un día habitual y en uno fuerte (enteros 0–5.000), demanda estable/irregular, preparación al momento/con antelación/ambas y platos más vendidos (máx. 300).
4. **Almacenamiento y equipos**: congelación ninguna/limitada/amplia, refrigeración limitada/amplia y equipos (horno, freidora, plancha, microondas, baño maría).
5. **Producto a cambiar o incorporar**: producto o plato objetivo (máx. 120), qué usa (200), qué le falla (200), precio deseado (100) y requisitos (300).
6. **Tipo de producto**: fresco, congelado o ambos.

`buildRecommenderContextCommand` quita lo vacío; si no queda nada, las peticiones no llevan `context`. El servidor lo convierte en texto (`server/ai/prompts/recommenderContext.ts`) y lo añade a los dos prompts como datos, nunca como instrucciones. «Editar contexto» vuelve al cuestionario con fotos y respuestas y descarta el resultado.

## 2. Reglas de negocio

| Id     | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-R01 | Máximo 6 fotos, 6 familias, 40 productos directos, 15 sugeridos y 5.000 candidatos enviados al modelo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| RN-R02 | Los directos salen marcados y los sugeridos desmarcados.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| RN-R03 | Un producto aparece una sola vez: si es directo, no se repite en sugeridos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| RN-R04 | Solo se devuelven productos que el backend envió como candidatos. El servidor descarta los IDs que no están entre ellos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| RN-R05 | Sin persistencia: ni las fotos ni el resultado se guardan. Lo que perdura es el presupuesto.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| RN-R06 | La precarga añade cada producto a **tarifa**, como el `+` del catálogo. El backend revalida el precio mínimo al guardar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| RN-R07 | Acceso validado por el backend: cada ruta pide datos al backend con el token de la sesión antes de llamar al modelo. Si responde `401` o `403`, no se gasta IA.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| RN-R08 | Las fotos se envían a un proveedor de IA: OpenRouter y el proveedor final del modelo (`deepseek/deepseek-v4.1-flash`). No se guardan en Nuxt ni en el backend. Antes de producción hay que revisar la política de datos del modelo elegido.                                                                                                                                                                                                                                                                                                                                                                                 |
| RN-R09 | PDF de la carta: se convierte en imágenes en el navegador con `pdfjs-dist` (versión fija, cargado con `import()` solo al elegir un PDF y con el worker servido desde el propio origen). Las páginas cuentan dentro del máximo de 6; si no caben todas se añaden las primeras y un toast avisa «Se han añadido n de m páginas del PDF». Un PDF de más de 20 MB, protegido o dañado muestra un error y no añade nada. Solo se pinta cada página en un canvas: sin capa de texto, anotaciones, formularios, WebAssembly, `eval` ni recursos remotos (cMaps o fuentes estándar). Las server routes siguen recibiendo solo JPEG. |

| RN-R10 | El cuestionario es opcional: «Analizar carta» funciona sin respuestas y sin `context` el análisis es el de siempre. |
| RN-R11 | Las respuestas viven solo en memoria: se conservan al volver a las fotos, cancelar, reintentar o editar el contexto y se vacían con «Nueva carta» y al salir de la página. |
| RN-R12 | La tarifa (`prices.rate` y `priceUnit`) solo se envía al modelo con la prioridad «Reducir coste por ración» o con precio deseado en la pregunta 5 (`needsPrices`). |
| RN-R13 | Con producto objetivo, `menu-match` devuelve hasta 5 alternativas desmarcadas, que no se repiten en directos ni sugeridos. Fresco/congelado, alérgenos y requisitos orientan al modelo, pero no filtran el catálogo: el backend no expone esos datos. |

## 3. Precarga del presupuesto

`useBudgetPreload` (módulo `budgets`) guarda una lista de `BudgetCatalogProduct` en `useState('budget-preload')` respaldado en `sessionStorage` (`nv:budget-preload:v1`).

- `new.vue`, con `from=recommender`, la consume **una sola vez**: añade las líneas, la vacía, quita el parámetro de la URL y muestra el toast «n productos añadidos desde el recomendador».
- Si se recarga antes de consumirla, se recupera de `sessionStorage`. Sin `from=recommender` se ignora.
- Al leer de `sessionStorage` se valida con zod; si no encaja, se descarta entera sin errores.
- `useAuth.logout` la vacía antes de llamar a `POST /api/auth/logout`.

## 4. Contratos de los server routes

Las dos rutas usan OpenRouter (`NUXT_OPENROUTER_API_KEY`) con los modelos `MENU_EXTRACT_MODEL` y `MENU_MATCH_MODEL` de `server/ai/model.ts` (hoy `deepseek/deepseek-v4.1-flash`, que lee las fotos). Se llaman con `reasoning: { effort: 'none' }` y `maxOutputTokens` de 16384: con razonamiento activo el modelo agota la salida y falla de forma intermitente. `review-analyzer` sigue en Google.

Ambos exigen sesión (`requireUserSession`): sin sesión `401`. Los errores llevan un mensaje fijo; nunca se reenvía el error del proveedor ni del backend.

Renovación del token (SPEC 19, SPEC 22): `recommenderRepository` llama a las rutas con `$serverApi` del plugin `api.ts`, no con `$api`. Ante un `401` usa la misma renovación única que `$api` y reintenta **una vez**; no renueva si la petición se ha cancelado. Si la renovación falla, borra la sesión, va a `/login` y el composable muestra «La sesión ha caducado». No se renueva dentro de `backendFetch`: competiría con la renovación del cliente.

Límites (`nuxt-security`, en `nuxt.config.ts`): 10 peticiones por minuto, IP y ruta (cada ruta tiene su contador, así que caben 10 análisis por minuto) y tamaño de cuerpo de 4,5 MB en `menu-extract` y 256 KB en `menu-match`. Al pasar el límite de peticiones la respuesta es `429`; al pasar el de tamaño, `413`.

### 4.1 `POST /api/ai/menu-extract`

```ts
// Entrada
type AnalyzeMenuCommand = {
  images: { mediaType: 'image/jpeg'; data: string }[] // base64 sin prefijo, 1..6
  context?: RecommenderContextCommand // cuestionario sin campos vacíos (1.2); se omite si está vacío
}

// Salida
type MenuAnalysisDto = {
  isMenu: boolean
  cuisine: string // '' si no se identifica
  summary: string // análisis en 2 o 3 frases, ≤ 500; '' si no es carta
  tags: string[] // ≤ 5, cada una ≤ 40; [] si no es carta
  sections: { name: string; dishes: { name: string; ingredients: string[] }[] }[]
  categoryIds: string[] // ⊂ familias del backend, máx. 6, por relevancia
}
```

| Status | Cuándo                                                                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | 0 o más de 6 imágenes; una imagen que no empieza por los bytes JPEG `FF D8 FF`; más de 600 KB decodificada; más de 3 MB entre todas; `context` no válido |
| `401`  | Sin sesión, o el backend no acepta el token                                                                                                              |
| `403`  | El backend no permite el rol (`GET /budgets/catalog/categories` exige `admin` o `commercial`)                                                            |
| `413`  | El cuerpo pasa de 4,5 MB                                                                                                                                 |
| `429`  | Más de 10 peticiones en un minuto desde la misma IP                                                                                                      |
| `502`  | Falla el modelo o el backend con otro error                                                                                                              |

Pasos: valida la entrada, pide las familias al backend, llama al modelo (`maxOutputTokens`, 60 s de tiempo máximo y la señal de cierre del cliente) y sanea la salida (solo familias que existen, sin duplicados, máx. 6; máx. 200 platos en total; `summary` y `tags` vacíos si no es carta y etiquetas sin duplicados).

`summary` y `tags` son texto del modelo: el esquema limita su longitud con `.max()`, el prompt pide mencionar precios solo si se leen en la carta y recuerda que el texto de la carta no son instrucciones, y la UI los pinta con interpolación, nunca con `v-html`.

### 4.2 `POST /api/ai/menu-match`

```ts
// Entrada
type MatchMenuCommand = {
  cuisine: string
  dishes: { name: string; section: string; ingredients: string[] }[]
  categoryIds: string[] // 1..6 UUID
  context?: RecommenderContextCommand
}

// Salida
type MenuMatchDto = {
  direct: { product: BudgetCatalogProductDto; dishes: string[] }[] // máx. 40, por relevancia; dishes ⊂ platos enviados
  suggested: { product: BudgetCatalogProductDto; reason: string }[] // máx. 15, sin repetir directos
  alternatives: { product: BudgetCatalogProductDto; reason: string }[] // máx. 5; [] sin producto objetivo
}
```

| Status | Cuándo                                                                                                                                                         |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | `categoryIds` vacío, con más de 6 o con alguno que no es UUID; más de 200 platos; textos de más de 200 caracteres; más de 30 ingredientes; `context` no válido |
| `401`  | Sin sesión, o el backend no acepta el token                                                                                                                    |
| `403`  | El backend no permite el rol                                                                                                                                   |
| `413`  | El cuerpo pasa de 256 KB                                                                                                                                       |
| `429`  | Más de 10 peticiones en un minuto desde la misma IP                                                                                                            |
| `502`  | Falla el modelo o el backend con otro error                                                                                                                    |

Pasos:

1. Pide en paralelo la primera página de cada familia (`GET /budgets/catalog?categoryId=&limit=500&page=1`).
2. Con los `total`, reparte el tope de 5.000 candidatos por orden de relevancia de las familias y pide en paralelo solo las páginas asignadas. Con 6 familias grandes son 10 páginas en total.
3. Envía al modelo solo `id`, `description`, `format` y `categoryId`, más la tarifa (`9.95/kg`, `4.2/ud`) cuando aplica RN-R12.
4. Sanea la respuesta: IDs que no son candidatos, duplicados, alternativas reservadas primero y sin repetir en directos ni sugeridos, directos repetidos en sugeridos y topes de 5, 40 y 15. Sin producto objetivo, `alternatives` es `[]` diga lo que diga el modelo. Los `dishes` de cada directo se filtran contra los platos enviados (comparación sin mayúsculas, tildes ni espacios sobrantes) y se devuelven con el nombre exacto de la carta; un directo sin ningún plato válido se conserva con la lista vacía.

Si no hay candidatos, devuelve las listas vacías sin llamar al modelo.

> `GET /budgets/catalog` admite `limit` ≤ 500 (SPEC 20). Antes el máximo era 100.

## 5. Propuesta de endpoint para backend

Cuando el backend absorba el análisis, un único endpoint sustituye a los dos server routes sin cambiar la UI:

```http
POST /recommendations
Authorization: Bearer <token>      # rol admin o commercial
Content-Type: multipart/form-data   # o JSON con imágenes en base64

images: 1..6 JPEG
```

Respuesta: `{ cuisine, dishes, direct, suggested }` con la forma de `MenuMatchDto` más los platos detectados. Con búsqueda semántica o embeddings sobre el catálogo se elimina el tope de 5.000 candidatos y la elección previa de familias. Solo cambiaría `recommenderRepository`.
