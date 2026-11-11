# SPEC 22 — Refactor (2/3): quitar duplicación en tablas, errores, rutas de IA y sesión

> **Status:** aprobado
> **Depends on:** SPEC 21
> **Date:** 2026-11-10
> **Objective:** Sustituir la lógica repetida de paginación, traducción de errores, rutas de IA y renovación del token por una única implementación compartida, sin cambiar ningún comportamiento.

## Why this spec exists

La revisión de arquitectura del 2026-11-10 (ver SPEC 21) encontró el mismo código copiado en varios sitios, con pequeñas diferencias. Cada copia es un lugar más donde corregir un fallo:

| Id  | Gravedad | Hallazgo                                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Media    | Los manejadores de `@update:page` y `@update:limit` se repiten en línea, en dos estilos, en `clients.vue:16-28`, `users.vue:29-41`, `commercial-management/index.vue:18-30`, `maps/blacklist.vue:20-32` y `products.vue:42-51`.                                                                                                                                             |
| P2  | Media    | El debounce de 300 ms que vuelve a la página 1 al filtrar se copia en `useClients:66-73`, `useProducts:56-63`, `useUsers:124-131`, `useCommercialManagement:62-69`, `useBlacklist:51-58` y `useBudgets:39-46`. Solo `useProducts` limpia el temporizador, y los demás lo tipan como `NodeJS.Timeout` en código de cliente. `useBudgetClientSelect` ya usa `watchDebounced`. |
| E1  | Media    | «`errorCode` del backend → clave i18n con `te()` y alternativa» está implementado de cuatro formas: `useClaimFlow.ts:96-116`, `useIncidentErrorToast.ts:8-18`, `useMenuRecommender.ts:24-28,163-167` y los composables de `budgets`, que hacen `error.data?.errorCode \|\| ''`.                                                                                             |
| S1  | Media    | `menu-extract.post.ts` y `menu-match.post.ts` repiten casi literalmente: `safeParse` → 400, `AbortSignal.any([timeout, clientClosed])`, el `catch` con 499/502 y el `console.error` recortado, y las constantes `MODEL_TIMEOUT_MS` y `MAX_DISHES`.                                                                                                                          |
| S2  | Baja     | `review-analyzer.post.ts:57-63` crea el proveedor de Google en línea. Las otras rutas usan `createOpenRouterProvider` de `server/utils`.                                                                                                                                                                                                                                    |
| S3  | Baja     | `config.public.apiBase.replace(/\/+$/, '')` aparece 4 veces (`login`, `logout`, `refresh` y `backendFetch`). `backendFetch.ts:40` lleva fijo el mensaje «No se ha podido consultar el catálogo».                                                                                                                                                                            |
| T1  | Media    | `recommenderRepository.ts:15-38` reimplementa la renovación del token ante un 401 y la vuelta a `/login`, que ya hace `$api` en `plugins/api.ts`. Además navega desde `infra`.                                                                                                                                                                                              |
| F1  | Baja     | La lectura de un `Blob` con `FileReader` está duplicada en `compressImage.ts:32-38` y `useBudgetPdf.ts:41-46`.                                                                                                                                                                                                                                                              |

## Scope

**In:**

- **Paginación y filtros (P1, P2):**
  - Nuevo `shared/ui/composables/usePaginatedList.ts`. Recibe `page`, `limit`, `filters` y `fetch`.
  - Expone `changePage(p)`, que asigna y recarga, y `changeLimit(l)`, que asigna, vuelve a la página 1 y recarga.
  - Registra un `watchDebounced` de 300 ms con `deep: true` sobre `filters`, que vuelve a la página 1 y recarga.
  - `useClients`, `useProducts`, `useUsers`, `useCommercialManagement`, `useBlacklist` y `useBudgets` lo usan y exponen `changePage` y `changeLimit`.
  - Las cinco páginas pasan a `@update:page="changePage"` y `@update:limit="changeLimit"`.
  - `budgets/index.vue` se alinea si hoy repite el mismo patrón.
- **Errores (E1):**
  - Nuevo `shared/utils/errors.ts` con:
    - `getErrorCode(err)`: devuelve `data.errorCode` o `''`.
    - `getErrorStatus(err)`: devuelve `statusCode` o `response.status`.
    - `resolveErrorKey(code, namespace, te)`: devuelve `${namespace}.${code}` si existe en i18n y, si no, `code`.
  - `useClaimFlow`, `useIncidentErrorToast`, `useMenuRecommender` y los composables de `budgets` lo usan.
  - Cada uno conserva sus alternativas actuales:
    - `claims.incidents.errors.generic` cuando no hay código;
    - `RATE_LIMITED` con `seconds` ante un 429 en reclamaciones;
    - el `429` del recomendador;
    - `''` en `budgets`.
- **Rutas de IA (S1, S2):**
  - Nuevo `server/utils/aiRoute.ts` con:
    - `parseBody(event, schema, message)`;
    - `modelAbortSignal(clientClosed)`, que devuelve `AbortSignal.any([AbortSignal.timeout(MODEL_TIMEOUT_MS), clientClosed])`;
    - `handleModelError(tag, error, clientClosed, message)`, que lanza 499 si el cliente canceló y, si no, registra el error recortado a 200 caracteres y lanza 502.
  - `MODEL_TIMEOUT_MS` y `MAX_DISHES` pasan a `recommender/domain/recommenderLimits.ts`.
  - Nuevo `server/utils/googleAi.ts` con `createGoogleProvider()`, que usa `review-analyzer`.
  - Los mensajes y los códigos HTTP de las tres rutas no cambian.
- **URL del backend (S3):**
  - Nuevo `server/utils/backendUrl.ts` con `backendUrl(path)`, que usan las rutas de `auth` y `backendFetch`.
  - `backendFetch` acepta `errorMessage` en sus opciones. Por defecto sigue siendo el texto actual.
- **Sesión (T1):**
  - `plugins/api.ts` expone también `$serverApi`: el mismo envoltorio de `$api`, sin `baseURL` y sin cabecera `Authorization`, porque las rutas de Nitro leen la sesión de la cookie.
  - Ante un 401, `$serverApi` reutiliza `refreshAccessToken` y `handleSessionExpired`. No renueva si la petición se canceló (`signal.aborted`).
  - `recommenderRepository` usa `$serverApi` y deja de importar `useUserSession` y `navigateTo`.
- **Blob (F1):**
  - Nuevo `shared/utils/blob.ts` con `blobToDataUrl(blob)`, que usan `compressImage.ts` y `useBudgetPdf.ts`.
- **Documentación:** AGENTS.md menciona `usePaginatedList` y `shared/utils/errors.ts` en la sección 3.1, y `server/utils/aiRoute.ts` en la sección 9.

**Out of scope (for future specs):**

- Cambiar las alternativas de error, p. ej. que `budgets` deje de mostrar un toast sin descripción. Va en la spec de comportamiento.
- Que `review-analyzer` acepte cancelación, use `maxOutputTokens` o devuelva el 400 en español. Son cambios de comportamiento o de contrato.
- Que `AiChat` pase por `$serverApi`: usa el transporte de `@ai-sdk/vue` y no se toca.
- Mover los códigos `BUDGET_*` a `budgets.errors.*`.
- Partir archivos grandes (SPEC 23).

## Data model

No introduce datos nuevos. Firmas de las utilidades nuevas:

```ts
// shared/ui/composables/usePaginatedList.ts
usePaginatedList({ page, limit, filters, fetch }): { changePage(p: number): void; changeLimit(l: number): void }

// shared/utils/errors.ts
getErrorCode(err: unknown): string
getErrorStatus(err: unknown): number | undefined
resolveErrorKey(code: string, namespace: string, te: (key: string) => boolean): string

// server/utils/aiRoute.ts
parseBody<T>(event, schema: ZodType<T>, message: string): Promise<T>
modelAbortSignal(clientClosed: AbortSignal): AbortSignal
handleModelError(tag: string, error: unknown, clientClosed: AbortSignal, message: string): never
```

## Implementation plan

1. **`usePaginatedList`:**
   - Crearlo y migrar `useClients` y `clients.vue`.
   - Comprobación: en `/clients`, cambiar de página, cambiar los registros por página y filtrar se comporta igual (vuelve a la página 1 y hace una sola petición por ráfaga de tecleo).
2. **Migrar el resto:** `products`, `users`, `commercial-management`, `blacklist` y `budgets`, uno por commit, con la misma comprobación en cada tabla.
3. **`errors.ts`:**
   - Migrar `useIncidentErrorToast` y `budgets`.
   - Después `useClaimFlow` y `useMenuRecommender`.
   - Comprobación: con mocks, un albarán inexistente, un 429 en reclamaciones y un error de incidencia muestran el mismo toast que antes.
4. **`aiRoute.ts` y `googleAi.ts`:**
   - Migrar `menu-extract`, `menu-match` y `review-analyzer`.
   - Comprobación: con un cuerpo inválido, las tres rutas devuelven el mismo 400; cancelar en `/recommender` da 499 sin log; el analizador de reseñas responde igual.
5. **`backendUrl.ts` y el parámetro de mensaje de `backendFetch`.**
   - Comprobación: login, logout y renovación funcionan.
6. **`$serverApi`:**
   - Migrar `recommenderRepository`.
   - Comprobación: con el `accessToken` caducado, el análisis renueva el token y termina. Con el refresh también caducado, vuelve a `/login`. Cancelar no dispara la renovación.
7. **`blob.ts`** y documentación en AGENTS.md.
8. **Pulido:** `pnpm lint`, `pnpm format`, `pnpm typecheck` y `pnpm build`.

## Acceptance criteria

- [ ] Ninguna página contiene manejadores en línea de `@update:page` o `@update:limit`.
- [ ] `grep -rn "setTimeout" app/modules/*/ui/composables` no encuentra debounces de filtros.
- [ ] `grep -rn "NodeJS.Timeout" app` no devuelve nada.
- [ ] Filtrar en cualquiera de las seis tablas hace una sola petición tras 300 ms y vuelve a la página 1.
- [ ] Cambiar los registros por página vuelve a la página 1.
- [ ] Ningún composable lee `data?.errorCode` directamente: todos usan `shared/utils/errors.ts`.
- [ ] Los toasts de error de reclamaciones, incidencias, recomendador y presupuestos muestran el mismo texto que antes en los casos de la prueba del paso 3.
- [ ] `menu-extract.post.ts` y `menu-match.post.ts` no contienen `AbortSignal.any`, `safeParse` ni `console.error` propios.
- [ ] Las tres rutas de IA devuelven los mismos códigos HTTP y mensajes que antes.
- [ ] `apiBase.replace(` aparece solo en `server/utils/backendUrl.ts`.
- [ ] `recommenderRepository.ts` no importa `useUserSession` ni llama a `navigateTo`.
- [ ] El recomendador renueva el token caducado y reintenta una vez, y no renueva tras una cancelación.
- [ ] `FileReader` aparece solo en `shared/utils/blob.ts`.
- [ ] `pnpm lint`, `pnpm typecheck` y `pnpm build` terminan sin errores.
- [ ] Prueba manual de la SPEC 21 repetida sin diferencias visibles ni errores en consola.

## Decisions

- **Sí:** `watchDebounced` de VueUse dentro de `usePaginatedList`. Ya es dependencia, limpia el temporizador solo y `useBudgetClientSelect` ya lo usa.
- **No:** un componente envoltorio de tabla. Las cinco tablas tienen columnas y filtros distintos. Lo repetido es el estado, no la vista.
- **Sí:** helpers de errores sin estado en `shared/utils`, y no un composable nuevo. `useErrorToast` sigue siendo el único que pinta, y cada módulo conserva su alternativa.
- **No:** unificar las alternativas de error. Cambiaría los mensajes que se ven y por eso va a la spec de comportamiento.
- **Sí:** `$serverApi` en el plugin y no un helper aparte. Así reutiliza la misma promesa de renovación en curso y no hay dos renovaciones a la vez.
- **No:** tocar el transporte de `AiChat`. Depende de `@ai-sdk/vue` y su gestión de errores va en otra spec.
- **Sí:** `MODEL_TIMEOUT_MS` y `MAX_DISHES` en `recommenderLimits.ts`. AGENTS.md (tras la SPEC 21) ya permite que `server/` importe constantes de `app/modules`.

## Risks

| Risk                                                                              | Mitigation                                                                                            |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `watchDebounced` con `deep` dispara en casos en que el `watch` actual no lo hacía | Se replica la misma fuente y la misma profundidad que tiene hoy cada `watch`, y se prueba cada tabla. |
| `$serverApi` cambia el flujo de sesión del recomendador                           | Paso propio con prueba de token caducado, refresh caducado y cancelación.                             |
| `handleModelError` registra algo distinto                                         | Mismo recorte a 200 caracteres y mismo prefijo `[ruta]`. Se revisa el log en una prueba.              |

## What is **not** in this spec

- Cambiar los mensajes o las alternativas de error, o el contrato de `review-analyzer`.
- Cambiar `AiChat`.
- Partir archivos grandes (SPEC 23).
- Tests unitarios.
