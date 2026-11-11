# SPEC 18 — Recomendador: productos a partir de la carta del restaurante

> **Status:** Implementado
> **Depends on:** SPEC 13, SPEC 16
> **Date:** 2026-11-10
> **Objective:** El comercial fotografía la carta de un restaurante, la IA propone los productos del catálogo que encajan con sus platos y otros complementarios, y los seleccionados se precargan como líneas en `/budgets/new`.

## Why this spec exists

La venta en el propio restaurante necesita un atajo: el comercial no puede repasar a mano miles de productos mientras lee la carta. La IA hace dos cosas que el catálogo no hace. Lee la carta desde una foto, y casa platos con productos aunque los nombres no coincidan («entrecot» frente a «lomo alto de vacuno»).

El catálogo tiene entre 3.000 y 20.000 productos, así que no cabe entero en el prompt. Por eso el análisis va en dos fases:

1. **Extracción:** la IA lee las fotos y elige las familias relevantes de `GET /budgets/catalog/categories`.
2. **Casado:** solo los productos de esas familias se envían al modelo, que devuelve IDs reales del catálogo.

Todo se hace en el frontal, sin cambios en el backend. La IA corre en server routes de Nuxt (`server/api/ai/*`), como `review-analyzer`. Esas rutas piden las familias y los productos al backend con el token de la sesión, de modo que el backend valida el token y el rol en cada análisis. El contrato se diseña para que backend lo absorba más adelante en un único endpoint sin cambiar la UI.

## Scope

**In:**

- **Nuevo módulo `app/modules/recommender/`** con `domain/`, `infra/` y `ui/`, siguiendo `AGENTS.md`.
- **Página `/recommender`** (`app/pages/(dashboard)/recommender.vue`) con `allowedRoles: ['admin', 'commercial']`.
  - Entrada «Recomendador» en `DashboardSideBar.vue`, justo después de «Presupuestos», con el icono `i-lucide-sparkles` y los mismos roles.
- **Diseño para móvil y tablet:** el comercial lo usa en el restaurante.
  - Una sola columna, botones grandes y barra de acción fija abajo.
- **Paso 1 — Fotos:**
  - Botón «Hacer foto» (`<input type="file" accept="image/*" capture="environment">`) y botón «Elegir de la galería» (`multiple`).
  - Máximo **6 fotos**. Al llegar al límite, los botones se desactivan y se indica «6/6».
  - Miniaturas con botón para quitar cada foto.
  - Cada foto se redimensiona en el navegador a **1600 px** en el lado mayor y se convierte a JPEG con calidad 0,8. Si pesa más de **500 KB**, se repite con calidad 0,6 y, si aún pesa más, a 1280 px. Así 6 fotos caben en el límite de 4,5 MB del cuerpo de Vercel.
  - Botón «Analizar carta», desactivado sin fotos.
- **Paso 2 — Análisis**, orquestado por el composable `useMenuRecommender`:
  1. `POST /api/ai/menu-extract` recibe las fotos. El servidor pide las familias al backend, llama al modelo y devuelve si es una carta, el tipo de cocina, los platos por sección y como máximo **6** `categoryIds` relevantes, ordenados por relevancia.
  2. `POST /api/ai/menu-match` recibe el tipo de cocina, los platos y los `categoryIds`. El servidor pide los productos de esas familias al backend, llama al modelo y devuelve los productos directos y los sugeridos, con el producto del catálogo completo.
  - La pantalla muestra el progreso en dos textos: «Leyendo la carta…» (paso 1) y «Buscando productos…» (paso 2).
- **Paso 3 — Resultado y selección:**
  - Cabecera con el tipo de cocina y el número de platos detectados.
  - Bloque plegable «Platos detectados», cerrado por defecto, con los platos agrupados por sección.
  - Bloque **«Para su carta»** (directos): como máximo **40** productos, ordenados por relevancia y **marcados** por defecto. Cada producto muestra la descripción, el formato y los platos que lo justifican.
  - Bloque **«Recomendados»** (sugeridos): como máximo **15** productos, **desmarcados** por defecto. Cada producto muestra la descripción, el formato y un motivo corto.
  - Un producto aparece una sola vez. Si es directo, no se repite en sugeridos.
  - No se muestran precios: se ven y se ajustan en el presupuesto.
  - Barra fija con «Crear presupuesto (n)», desactivado con n = 0, y «Nueva carta», que vuelve al paso 1 sin fotos.
- **Traspaso al presupuesto:**
  - Nuevo composable `useBudgetPreload` en el módulo `budgets`. Guarda una lista de `BudgetCatalogProduct` en estado compartido (`useState`) respaldado en `sessionStorage` con la clave `nv:budget-preload:v1`.
  - «Crear presupuesto» guarda los productos marcados y navega a `/budgets/new?from=recommender`.
  - `new.vue`, con `from=recommender`, consume la precarga **una sola vez**: añade cada producto con `addProduct` (a tarifa, como el `+` del catálogo), vacía la precarga, quita el parámetro de la URL y muestra el toast «n productos añadidos desde el recomendador».
  - Si se recarga `/budgets/new` antes de consumir la precarga, se recupera de `sessionStorage`. Sin `from=recommender`, la precarga se ignora y el formulario empieza vacío.
  - Al leer de `sessionStorage`, la precarga se valida con zod contra la forma de `BudgetCatalogProduct`. Si no encaja, se descarta entera sin errores.
  - `useAuth.logout` vacía la precarga, porque una tablet puede compartirse.
  - El cliente y el comercial se eligen en el formulario de presupuesto, como hasta ahora.
- **Estados y errores:**
  - Si la IA indica que no es una carta, o no hay platos, se muestra el estado vacío «No se ha reconocido ninguna carta» con «Probar con otras fotos». Las fotos se conservan.
  - Si hay platos pero ningún producto casa, se muestra «No hemos encontrado productos del catálogo para esta carta» con «Nueva carta».
  - Si falla cualquier llamada, aparece un toast de error y el botón «Reintentar», que repite el análisis completo con las mismas fotos.
  - Mientras se analiza, «Analizar carta» y la edición de fotos quedan desactivados.
- **Server routes de IA** (`server/api/ai/`):
  - `menu-extract.post.ts` y `menu-match.post.ts`, con `generateText` y `output: Output.object({ schema })` del SDK `ai` (`generateObject` está obsoleto en `ai@7`), esquemas `zod` y el proveedor `@openrouter/ai-sdk-provider` (clave `NUXT_OPENROUTER_API_KEY`).
  - Prompts en `server/ai/prompts/menuExtract.ts` y `server/ai/prompts/menuMatch.ts`. Todo en español y sin inventar productos.
  - **Acceso validado por el backend:**
    - Ambas rutas exigen sesión con `requireUserSession(event)` de `nuxt-auth-utils`. Sin sesión, `401`.
    - Antes de llamar al modelo, cada ruta pide datos al backend con el `accessToken` de la sesión, mediante `server/utils/backendFetch.ts`: `menu-extract` pide `GET /budgets/catalog/categories` y `menu-match` pide `GET /budgets/catalog`. Esos endpoints exigen Bearer y rol `admin` o `commercial`.
    - Si el backend responde `401` o `403`, la ruta responde lo mismo con un mensaje fijo y **no llama al modelo**. Así una sesión fabricada, con un token caducado o con otro rol, no gasta IA. El rol de la cookie solo decide qué ve la UI.
  - **Catálogo en el servidor (`menu-match`):**
    - Para cada `categoryId`, pide `GET /budgets/catalog?categoryId=&limit=100&page=` (el backend rechaza un `limit` mayor que 100). Las familias se piden en paralelo y, de cada una, la primera página y después el resto en paralelo hasta completar su `total`, usando el `limit` que devuelve el backend.
    - Como máximo **5.000** candidatos: se llenan por el orden de relevancia de las familias y, al llegar al tope, se deja de paginar.
    - Al modelo solo se le envía la lista compacta (`id`, `description`, `format`, `categoryId`). La respuesta lleva el DTO completo de cada producto elegido, con sus precios e IVA.
  - El servidor **sanea** la respuesta del modelo antes de devolverla:
    - descarta los `categoryIds` que no ha devuelto el backend y los `productId` que no están entre los candidatos;
    - quita los duplicados;
    - saca de sugeridos los productos que ya son directos;
    - aplica los topes de 6 familias, 40 directos y 15 sugeridos.
  - Validación de entrada con zod en el servidor; si no se cumple, `400`:
    - `menu-extract`: entre 1 y 6 imágenes. Cada `data` se decodifica de base64, empieza por los bytes JPEG `FF D8 FF` y pesa como máximo 600 KB decodificada. Entre todas, como máximo 3 MB decodificadas.
    - `menu-match`: entre 1 y 6 `categoryIds`, todos UUID. Como máximo 200 platos. `cuisine`, `name`, `section` y cada ingrediente tienen 200 caracteres como máximo, y cada plato 30 ingredientes como máximo.
  - El esquema de salida del modelo limita la longitud de los textos con `.max()`: `cuisine` 100, nombres de sección y de plato 200, `reason` 300.
  - Las llamadas al modelo llevan `maxOutputTokens` y un tiempo máximo de 60 s (`abortSignal`).
  - Errores: si falla el modelo, la ruta responde `502` con un mensaje fijo, sin reenviar el error del proveedor. Si falla el backend con un error distinto de `401` o `403`, `502` con otro mensaje fijo. No se registra en logs el base64 de las imágenes.
  - **Vercel:** `maxDuration` de las dos rutas a 90 s en la configuración de Nitro (`nitro.vercel.functions`), comprobando que el plan lo admite.
- **Texto que viene del modelo:** platos, secciones, tipo de cocina y motivos se pintan siempre con interpolación `{{ }}`. Nunca con `v-html` ni `marked`.
- **Textos:** `app/modules/recommender/ui/recommender.es.ts`, registrado en `i18n/locales/es.ts`; clave `sideBar.recommender`; y el texto del toast de precarga en `budgets.es.ts`.
- **Documentación** (breve):
  - Nuevo `docs/recommender-flujo-funcional.md`: flujo, reglas de negocio, contratos de los dos server routes y propuesta de endpoint de backend para la migración.
  - `docs/budgets-flujo-funcional.md`: precarga desde el recomendador.
  - `AGENTS.md`: módulo `recommender` en la lista de módulos.
- Verificación de interfaz con el MCP de Playwright: 375 px en claro con un usuario admin y 768 px en oscuro con un usuario comercial.

**Out of scope (for future specs):**

- Mover el análisis al backend (`POST /recommendations` con búsqueda semántica o embeddings).
- Guardar el análisis o las fotos (historial por cliente o por restaurante).
- Lanzar el recomendador desde la ficha de un lugar en `/maps`.
- Elegir el cliente dentro del recomendador.
- Sugerir cantidades o mostrar precios en el recomendador.
- Corregir a mano los platos detectados antes del casado.
- Límite de peticiones por usuario o IP (lo pone `nuxt-security` en la SPEC 19).
- Tests automatizados.

## Data model

Contrato con los server routes (`recommender/infra/`):

```ts
// infra/command/AnalyzeMenuCommand.ts
type AnalyzeMenuCommand = {
  images: { mediaType: 'image/jpeg'; data: string }[] // base64 sin prefijo data:, 1..6
}

// infra/dto/MenuAnalysisDto.ts
type MenuAnalysisDto = {
  isMenu: boolean
  cuisine: string // «Italiana», «Asador»…; '' si no se identifica
  sections: { name: string; dishes: { name: string; ingredients: string[] }[] }[]
  categoryIds: string[] // ⊂ familias del backend, máx. 6, por relevancia
}

// infra/command/MatchMenuCommand.ts
type MatchMenuCommand = {
  cuisine: string
  dishes: { name: string; section: string; ingredients: string[] }[]
  categoryIds: string[] // 1..6 UUID
}

// infra/dto/MenuMatchDto.ts
type MenuMatchDto = {
  direct: { product: BudgetCatalogProductDto; dishes: string[] }[] // máx. 40, por relevancia
  suggested: { product: BudgetCatalogProductDto; reason: string }[] // máx. 15, sin repetir directos
}
```

Dominio (`recommender/domain/`):

```ts
// MenuAnalysis.ts
type MenuDish = { name: string; section: string; ingredients: string[] }
type MenuAnalysis = { isMenu: boolean; cuisine: string; dishes: MenuDish[]; categoryIds: string[] }
// buildMenuAnalysis(dto): aplana secciones → dishes

// Recommendation.ts
type RecommendationKind = 'direct' | 'suggested'
type RecommendationItem = {
  product: BudgetCatalogProduct // de ~/modules/budgets/domain: trae precios e IVA para la línea
  kind: RecommendationKind
  dishes: string[] // directos
  reason: string | null // sugeridos
}
type Recommendation = { cuisine: string; dishes: MenuDish[]; items: RecommendationItem[] }
// buildRecommendation(matchDto, analysis): mapea cada producto con buildBudgetCatalogProduct
```

Estado de la UI (`useMenuRecommender`):

```ts
type RecommenderStatus =
  'idle' | 'reading' | 'matching' | 'done' | 'notMenu' | 'noProducts' | 'error'
// photos: { id: string; previewUrl: string; data: string }[]  (máx. 6)
// recommendation: Recommendation | null
// selectedIds: Set<string>  (directos marcados al terminar)
```

Precarga (`budgets/ui/composables/useBudgetPreload.ts`):

```ts
// useState<BudgetCatalogProduct[]>('budget-preload') + sessionStorage 'nv:budget-preload:v1'
// set(products), consume(): BudgetCatalogProduct[] (devuelve y vacía), clear()
// consume() valida con zod lo leído de sessionStorage; si no encaja, devuelve [] y vacía
```

Utilidad del servidor (`server/utils/backendFetch.ts`):

```ts
// backendFetch<T>(event, path, options?): Promise<T>
// Llama a requireUserSession, añade `Authorization: Bearer <tokens.accessToken>` y usa config.public.apiBase.
// Backend 401/403 → mismo statusCode con mensaje fijo; otro error → 502 con mensaje fijo.
```

Conventions:

- Constantes en el dominio del recomendador: `RECOMMENDER_MAX_PHOTOS = 6`, `RECOMMENDER_MAX_CATEGORIES = 6`, `RECOMMENDER_MAX_DIRECT = 40`, `RECOMMENDER_MAX_SUGGESTED = 15`, `RECOMMENDER_MAX_CANDIDATES = 5000` y `RECOMMENDER_CATALOG_PAGE_LIMIT = 100`. Las server routes las importan del dominio.
- Modelos de IA en `server/ai/model.ts`: `AI_MODEL` (`gemini-3.8-flash`, Google) para `chat` y `review-analyzer`, y `MENU_EXTRACT_MODEL` y `MENU_MATCH_MODEL` (`deepseek/deepseek-v4.1-flash`, OpenRouter) para el recomendador. Los dos de OpenRouter se llaman con `reasoning: { effort: 'none' }` y `maxOutputTokens` de 16384: con razonamiento activo el modelo agota la salida y devuelve respuestas vacías o que no se pueden interpretar.
- Las rutas del servidor importan `BUDGETS_API_PATHS` del módulo `budgets`, como `refresh.post.ts` importa `AUTH_API_PATHS`.
- `recommenderRepository` llama a los server routes con `$fetch` y no con `$api`, porque son rutas de Nuxt y no del backend. Siempre devuelve entidades de dominio.
- Las fotos y el resultado no se persisten. Solo la precarga pasa por `sessionStorage`, y se borra al consumirla.

## Implementation plan

1. **Esqueleto del módulo y la página:**
   - `app/modules/recommender/` con `domain/`, `infra/`, `ui/` y sus barrels.
   - `recommender.es.ts` registrado en `i18n/locales/es.ts`.
   - Página `recommender.vue` con `definePageMeta` de roles y título.
   - Entrada del menú lateral.
   - Comprobación: admin y comercial ven «Recomendador» y entran; `coordinator` no ve la entrada y es redirigido.
2. **Paso de fotos:**
   - `ui/utils/compressImage.ts` (canvas → JPEG de 1600 px como máximo, con la bajada de calidad y de tamaño hasta 500 KB).
   - Componente `RecommenderPhotoPicker.vue` con cámara, galería, miniaturas, quitar y contador.
   - Estado `photos` en `useMenuRecommender`.
   - Comprobación: a 375 px se añaden 6 fotos, la séptima no se admite y cada foto enviada pesa 500 KB o menos.
3. **Server route de extracción:**
   - `server/utils/backendFetch.ts` y la constante del modelo en `server/ai/`.
   - `server/ai/prompts/menuExtract.ts` y `server/api/ai/menu-extract.post.ts`: validación de entrada (bytes JPEG y pesos), familias con `backendFetch`, modelo con `maxOutputTokens` y tiempo máximo, esquema con longitudes máximas y saneado de `categoryIds`.
   - `maxDuration` de Vercel en `nuxt.config.ts`.
   - Comprobación:
     - con una carta real devuelve platos y familias que existen;
     - sin sesión, `401`; con sesión de `read_only`, `403` sin llamar al modelo; con una sesión fabricada con un token falso, `401`;
     - un PNG renombrado como JPEG o una imagen de más de 600 KB, `400`.
4. **Server route de casado:**
   - `server/ai/prompts/menuMatch.ts` y `server/api/ai/menu-match.post.ts`: validación de entrada, paginación del catálogo en paralelo con el tope de candidatos, modelo y saneado de IDs, duplicados y topes.
   - Comprobación: ningún producto devuelto es ajeno a los candidatos, y un `categoryId` que no es UUID o más de 6 devuelven `400`.
5. **Infra y dominio del recomendador:**
   - Commands, DTOs, `recommenderApiPaths.ts` y `recommenderRepository` (`analyzeMenu` y `matchMenu`).
   - `buildMenuAnalysis` y `buildRecommendation`, más las constantes.
   - Comprobación: el repositorio devuelve `MenuAnalysis` y `Recommendation`.
6. **Orquestación en `useMenuRecommender`:**
   - Extracción y después casado.
   - Estados `reading`, `matching`, `done`, `notMenu`, `noProducts` y `error`; `analyze`, `retry` y `reset`. Errores con `useErrorToast`.
   - Comprobación: el flujo completo con una carta italiana devuelve directos y sugeridos, y cortar la red en mitad del análisis lleva a `error` sin perder las fotos.
7. **Resultado y selección:**
   - Componentes `RecommenderResult.vue`, `RecommenderProductItem.vue` y `RecommenderActionBar.vue`.
   - Directos marcados, sugeridos desmarcados y contador «Crear presupuesto (n)».
   - Estados vacíos y botón «Reintentar».
   - Comprobación: a 375 px y a 768 px la barra queda fija y la lista no desborda en horizontal.
8. **Precarga del presupuesto:**
   - `useBudgetPreload` en `budgets/ui/composables/`, con validación zod al leer de `sessionStorage`.
   - «Crear presupuesto» llama a `set` y navega.
   - `new.vue` consume la precarga con `from=recommender`, añade las líneas, limpia la URL y muestra el toast.
   - `useAuth.logout` llama a `clear`.
   - Comprobación:
     - las líneas aparecen a tarifa con su IVA, y volver a entrar en `/budgets/new` no las repite;
     - con un valor manipulado en `nv:budget-preload:v1`, el formulario empieza vacío y sin errores en consola.
9. **Documentación:**
   - `docs/recommender-flujo-funcional.md`:
     - propósito y flujo;
     - reglas de negocio (RN-R01 a RN-R08: topes, marcado por defecto, sin duplicados, solo IDs del catálogo, sin persistencia, precarga a tarifa, acceso validado por el backend y fotos enviadas a un proveedor de IA);
     - contratos de `menu-extract` y `menu-match`;
     - propuesta de `POST /recommendations` para backend.
   - `docs/budgets-flujo-funcional.md`: precarga desde el recomendador, y nota en el contrato de `GET /budgets/catalog` de que `limit` admite como máximo 100.
   - `AGENTS.md`: añadir `recommender` a «Módulos actuales».
10. **Pulido:** `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] Admin y comercial ven «Recomendador» en el menú lateral y acceden a `/recommender`. `read_only` y `coordinator` no ven la entrada y no pueden entrar.
- [ ] A 375 px y a 768 px se puede hacer una foto con la cámara y elegir otras de la galería, sin scroll horizontal.
- [x] Al llegar a 6 fotos, los botones de añadir se desactivan y el contador muestra «6/6». Cada foto se puede quitar.
- [ ] Ninguna imagen enviada a `/api/ai/menu-extract` supera 1600 px en su lado mayor ni 500 KB, y 6 fotos se envían sin error en Vercel.
- [ ] `POST /api/ai/menu-extract` y `POST /api/ai/menu-match` sin sesión, o con una sesión cuyo token no acepta el backend, responden `401` sin llamar al modelo.
- [ ] Las dos rutas responden `403` con una sesión de `read_only` o de `coordinator`, sin llamar al modelo.
- [ ] `menu-extract` responde `400` con 0 o más de 6 imágenes, con una imagen que no es JPEG por sus bytes, con una de más de 600 KB o con más de 3 MB en total.
- [ ] `menu-match` responde `400` con `categoryIds` vacíos, con más de 6, con alguno que no es UUID o con textos que superan los máximos.
- [ ] Si falla el modelo, la respuesta es `502` con un mensaje fijo que no incluye el error del proveedor.
- [x] Ningún texto que devuelve el modelo se pinta con `v-html`.
- [ ] Un valor manipulado en `nv:budget-preload:v1` se descarta, y «Cerrar sesión» vacía la precarga.
- [ ] Con la carta de un restaurante italiano que tiene «Entrecot» en carnes, «Para su carta» incluye un producto de vacuno con «Entrecot» entre sus platos, y «Recomendados» incluye al menos un producto complementario con su motivo.
- [x] Todos los productos del resultado existen en el catálogo, y ninguno aparece dos veces ni en los dos bloques.
- [x] Hay como máximo 40 directos, todos marcados, y como máximo 15 sugeridos, todos desmarcados.
- [ ] Durante el análisis se ve «Leyendo la carta…» y después «Buscando productos…», y no se pueden editar las fotos.
- [ ] La foto de algo que no es una carta lleva al estado «No se ha reconocido ninguna carta» y conserva las fotos.
- [x] Si falla una llamada, aparece un toast y «Reintentar» repite el análisis con las mismas fotos.
- [x] «Crear presupuesto (n)» refleja los marcados y se desactiva con n = 0.
- [ ] Al pulsar «Crear presupuesto», `/budgets/new` muestra exactamente los n productos como líneas a tarifa, con su IVA, y el toast «n productos añadidos desde el recomendador». El cliente está vacío.
- [ ] Recargar `/budgets/new?from=recommender` antes de que se consuma la precarga conserva las líneas. Abrir después `/budgets/new` desde el menú muestra el formulario vacío.
- [ ] El presupuesto precargado se guarda con «Guardar» igual que uno hecho a mano (SPEC 16).
- [x] 375 px en claro y 768 px en oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [x] Existe `docs/recommender-flujo-funcional.md` con los contratos y la propuesta de backend. `budgets-flujo-funcional.md` y `AGENTS.md` mencionan el recomendador.
- [x] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** todo en el frontal, con la IA en server routes de Nuxt, y en backend más adelante. El patrón de server routes de IA ya existe, y el MVP no espera a backend. El contrato se documenta para migrarlo tal cual.
- **No:** endpoint de backend desde el principio. Bloquearía el MVP; queda como spec futura.
- **Sí:** dos fases (extraer y elegir familias, luego casar con los candidatos). Con 3.000 a 20.000 productos, el catálogo entero no cabe en el prompt con garantías.
- **No:** búsqueda por términos con `?description=`. Es literal, falla con los sinónimos («entrecot» frente a «lomo alto») y multiplica las llamadas.
- **Sí:** las server routes piden las familias y el catálogo al backend con el token de la sesión. Hoy la sesión se puede fabricar (`session.post.ts`, SPEC 19 C1), así que el rol de la cookie no basta. Así el backend valida el token y el rol antes de gastar IA, el recomendador no depende de la SPEC 19, el móvil no descarga ni vuelve a subir miles de productos con la cobertura de un restaurante, y el prompt de casado no lleva datos que mande el cliente.
- **No:** validar el token con un endpoint de perfil. No existe en el contrato, y los endpoints del catálogo ya exigen el rol.
- **Sí:** familias de `GET /budgets/catalog/categories` y productos de `GET /budgets/catalog?categoryId=` con `limit=100`. Reutiliza endpoints existentes, y los productos ya traen precios e IVA para la línea.
- **No:** endpoint compacto de catálogo nuevo. Se prefiere no pedir trabajo extra a backend, que ya acepta `limit` hasta 100.
- **Sí:** el composable orquesta las dos llamadas y las server routes no guardan estado. La UI muestra el progreso de cada fase y cada petición queda por debajo del tiempo máximo de Vercel.
- **Sí:** OpenRouter con `deepseek/deepseek-v4.1-flash` para `menu-extract` y `menu-match`, con un modelo por ruta. `gemini-2.5-flash` ya no estaba disponible para cuentas nuevas y `gemini-3.8-flash` no respondía con la clave del proyecto (tampoco en `chat`). `chat` y `review-analyzer` siguen en Google con `gemini-3.8-flash`.
- **Sí:** `generateText` con `Output.object`. `generateObject` está obsoleto en `ai@7`.
- **No:** tocar aquí las rutas de IA existentes más allá del modelo. Las protege la SPEC 19.
- **Sí:** límites de entrada y validación de los bytes JPEG en el servidor. Las imágenes y los platos los envía el cliente, y sin límites una sola llamada podría mandar un prompt enorme.
- **Sí:** validar la precarga al leerla. `sessionStorage` lo puede editar el usuario. El backend vuelve a comprobar el precio mínimo al guardar, pero la forma del dato no debe romper el formulario.
- **Sí:** el servidor sanea la salida del modelo (IDs, duplicados y topes). La UI nunca recibe un producto inventado.
- **Sí:** precargar `/budgets/new` y no presupuestar dentro del recomendador. Reutiliza precios, mínimos, IVA y guardado sin duplicar el formulario.
- **Sí:** estado compartido respaldado en `sessionStorage` y consumido una vez. Sobrevive a una recarga sin que la precarga reaparezca en presupuestos posteriores.
- **No:** IDs en la URL. Haría falta un endpoint de productos por ID que no existe.
- **Sí:** análisis efímero. Ni las fotos ni el resultado se guardan; lo que perdura es el presupuesto. El historial va en otra spec.
- **Sí:** cliente en el presupuesto, no en el recomendador. El flujo en el restaurante se queda en fotos y resultado, y el cliente puede no estar dado de alta todavía.
- **Sí:** directos marcados y sugeridos desmarcados, sin precios. El comercial confirma rápido lo evidente y decide el upsell. Los precios se ajustan en el presupuesto.
- **Sí:** máximo 6 fotos de 500 KB como máximo. Las fotos originales del móvil pesan 5–10 MB, y Vercel limita el cuerpo de la petición a 4,5 MB.
- **Sí:** diseño para móvil y tablet. Es el uso principal, en el propio restaurante.
- **Sí:** verificación con Playwright reducida a dos combinaciones (375 px claro con admin, 768 px oscuro con comercial) y documentación breve, para entregar antes.

## Risks

| Risk                                                                                  | Mitigation                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El modelo inventa productos o devuelve IDs que no existen                             | Saneado en el servidor contra los candidatos del backend. Solo se aceptan IDs enviados al modelo                                                                                            |
| La IA elige familias equivocadas y faltan productos evidentes                         | Hasta 6 familias, y el prompt pide incluir las de bebidas, aceites y básicos si la carta lo sugiere. El comercial puede añadir lo que falte en el presupuesto                               |
| Familias muy grandes hacen el prompt de casado demasiado largo o lento                | Tope de 5.000 candidatos y solo `id`, `description`, `format` y `categoryId`. Si el tope se alcanza a menudo, es el motivo para migrar a búsqueda semántica en backend                      |
| Tiempo máximo de las funciones de Vercel                                              | Dos peticiones separadas, `abortSignal` de 60 s en el modelo y `maxDuration` de 90 s. Se comprueba en el paso 3 que el plan lo admite                                                       |
| Límite de 4,5 MB del cuerpo en Vercel                                                 | Fotos de 500 KB como máximo en el cliente y 3 MB en total validados en el servidor                                                                                                          |
| Cartas manuscritas, con reflejos o en pizarra                                         | Estado «No se ha reconocido ninguna carta» con reintento conservando las fotos, más varias fotos por carta                                                                                  |
| Coste de la IA por llamadas abusivas                                                  | El backend valida token y rol antes de cada llamada al modelo, máximo 6 imágenes y compresión. Sin límite de peticiones hasta la SPEC 19: riesgo aceptado para el MVP, solo usuarios reales |
| El token caduca durante el uso (la renovación no funciona, SPEC 19 B1)                | La ruta responde `401` con mensaje fijo y el toast pide volver a entrar. Lo arregla la SPEC 19                                                                                              |
| Las fotos se envían a un proveedor de IA (OpenRouter y el proveedor final del modelo) | No se guardan ni en Nuxt ni en backend. Una carta es información pública del restaurante. Se indica en la documentación funcional                                                           |
| El proveedor puede usar las fotos para entrenar                                       | Revisar la política de datos del modelo elegido en OpenRouter antes de producción (comprobación de producción de la SPEC 19)                                                                |
| La precarga reaparece en un presupuesto posterior                                     | Solo se consume con `from=recommender`, se vacía al consumirla y vive en `sessionStorage`, no en `localStorage`                                                                             |
| Texto en la foto con instrucciones para el modelo (inyección de prompt)               | Salida con esquema y longitudes máximas, IDs filtrados contra los candidatos y texto pintado con interpolación, nunca con `v-html`                                                          |
| El usuario edita los precios de la precarga en `sessionStorage`                       | El backend recalcula y revalida el precio mínimo al guardar (`budgets-endpoints.md`). La precarga se valida con zod al leerla                                                               |

## What is **not** in this spec

- Migración del análisis a backend (`POST /recommendations`, embeddings o búsqueda semántica).
- Historial de análisis o fotos guardadas.
- Acceso desde la ficha de un lugar en `/maps`.
- Elegir el cliente, sugerir cantidades o mostrar precios en el recomendador.
- Corregir a mano los platos detectados.
- Límite de peticiones (SPEC 19).
- Tests automatizados.
