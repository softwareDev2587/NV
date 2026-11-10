# SPEC 21 — Refactor (1/3): limpieza, comprobación de tipos y respeto de capas

> **Status:** aprobado
> **Depends on:** Ninguna (revisión de arquitectura del 2026-11-10; la siguen la SPEC 22 y la SPEC 23)
> **Date:** 2026-11-10
> **Objective:** Eliminar código muerto, añadir la comprobación de tipos y llevar cada mapper, payload y regla de negocio a la capa que le corresponde según AGENTS.md, sin cambiar ningún comportamiento.

## Why this spec exists

La revisión de arquitectura del 2026-11-10 analizó todos los módulos de `app/modules`, las páginas, el plugin, los middlewares y `server/` con AGENTS.md y la skill de Nuxt como referencia.

### Lo que está bien hecho (y no se toca)

- Las tres capas por módulo se respetan casi siempre: los componentes no importan `infra` ni llaman a repositorios.
- Los repositorios devuelven entidades de dominio, salvo la excepción de A1.
- Los cálculos de presupuestos viven en `budgets/domain/budgetCalculations.ts` (céntimos y `bigint`, igual que el servidor). Los límites de reclamaciones están en `claims/domain/ClaimLimits.ts`.
- Mocks detrás de `useClaimMocks` y con los DTOs del contrato real.
- Las cinco tablas usan `TablePagination`, `ClearFiltersButton` y `countActiveFilters`.
- Solo iconos Lucide.
- La duración de los toasts se define una sola vez, en `app.vue`.
- `allowedRoles` está tipado y es coherente con `DashboardSideBar`.
- Seguridad conforme a la SPEC 19: zod con `.max()`, `requireUserSession`, `backendFetch` antes del modelo, `refreshToken` en `secure` y `v-html` solo con DOMPurify.
- La cancelación funciona de punta a punta (`AbortController` y `getRequestAbortSignal`).
- `pdfjs-dist` y `pdfmake` se cargan en diferido.
- Los datos se cargan en `onMounted` de forma coherente: no hace falta SSR de datos en un panel con sesión.
- `pnpm lint` termina con 0 errores (3 avisos).

### Hallazgos que cubre esta spec

| Id  | Gravedad | Hallazgo                                                                                                                                                                                                                                                                                                                             |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| L1  | Media    | `shared/ui/composables/useApi.ts` no se usa en ningún sitio.                                                                                                                                                                                                                                                                         |
| L2  | Baja     | `maps/domain/MapLocation.ts` está vacío y el barrel lo reexporta.                                                                                                                                                                                                                                                                    |
| L3  | Baja     | `nuxt.config.ts` declara `imports.dirs: '~/app/composables'` y `components: '~/components'`. Ninguna de las dos carpetas existe (`~` ya es `app/`).                                                                                                                                                                                  |
| L4  | Baja     | No hay script de comprobación de tipos. `vue-tsc` no está instalado.                                                                                                                                                                                                                                                                 |
| L5  | Baja     | Avisos de lint: `PlaceBentoGrid.vue:36` y `PlaceReviews.vue:76` declaran como obligatorios props que tienen valor por defecto. `AiChat.vue:20` usa `v-html` saneado sin justificarlo en el código.                                                                                                                                   |
| L6  | Media    | Textos fuera de i18n: «Cerrar sesión» (`DashboardSideBar.vue:32`), «Mapa» y «Ver lista» (`maps/index.vue:18,26`), «Tu ubicación» y «Zona de búsqueda» (`MapsView.vue:26,34`), y el título `'Error'` de `useErrorToast.ts:8`.                                                                                                         |
| L7  | Baja     | `MapsView.vue:50,56,84-93` tipa `prospects: any[]` y accede a `(window as any).google`. Contempla tres formas de prospecto, pero `Place` solo tiene `location`.                                                                                                                                                                      |
| L8  | Baja     | `useBudgetPdf.ts:104` deja un `console.error`.                                                                                                                                                                                                                                                                                       |
| L9  | Baja     | `claimRepository.ts:15` e `incidentRepository.ts:8` importan los mocks de forma estática: los 728 líneas de `incidentMock.ts` entran en el bundle de producción aunque el flag esté desactivado.                                                                                                                                     |
| L10 | Baja     | Comentarios desfasados: `server/ai/model.ts:1` dice que el modelo es para chat y reseñas (solo lo usa `review-analyzer`). `nuxt.config.ts:104` habla de JPEG de 500 KB, pero el servidor admite 600 KB.                                                                                                                              |
| L11 | Baja     | `layouts/dashboard.vue:26-30` añade un listener a `matchMedia` y no lo quita nunca.                                                                                                                                                                                                                                                  |
| L12 | Baja     | Imports que se saltan los barrels (`maps/ui/composables`, `useBlacklist.ts:1-2`). Imports explícitos de componentes que ya se autoimportan (`maps/[id].vue:150-159`).                                                                                                                                                                |
| C1  | Alta     | `commercialManagementRepository.getPlaceInteractions` devuelve el DTO. `useCommercialPlaceDetail.ts:1-12` tipa su estado con `PlaceInteractionsDto`. Viola la regla de oro.                                                                                                                                                          |
| C2  | Media    | `CreateInteractionDto` y `UpdatePlaceStatusDto` son payloads de escritura y viven en `dto/`. El módulo no tiene `infra/command/`.                                                                                                                                                                                                    |
| C3  | Baja     | Mappers dentro de repositorios: `mapsRepository.ts:53-57` (`fullName` de comerciales) y `budgetCatalogRepository.ts:24` (categorías).                                                                                                                                                                                                |
| C4  | Baja     | `incidentRepository.getIncidents` (`:22-33`) no declara el tipo de retorno y devuelve `pagination` del DTO tal cual.                                                                                                                                                                                                                 |
| C5  | Baja     | `useBudgets.ts:2,13` tipa con `BudgetStatusDto` aunque existe `BudgetStatus` en el dominio. `BudgetCommercialOption.ts:10-19` tiene dos builders idénticos.                                                                                                                                                                          |
| C6  | Baja     | `useAuth.ts:17,39` llama a `$fetch('/api/auth/*')` sin repositorio. `auth`, que AGENTS.md pone como referencia canónica, no tiene repositorio.                                                                                                                                                                                       |
| D1  | Media    | Reglas de negocio en `useClaimFlow.ts`: patrón del número de albarán (`:26`, `:53-57`), completitud del borrador (`canSubmit`, `:66-81`) y los límites de fotos (`:218-249`).                                                                                                                                                        |
| D2  | Baja     | Validadores de cantidad, importe y porcentaje en `useBudgetLines.ts:12-38`.                                                                                                                                                                                                                                                          |
| D3  | Baja     | El límite de 1000 caracteres por comentario está repetido en `IncidentDetailComments.vue:146` y `incidentMock.ts:37`.                                                                                                                                                                                                                |
| D4  | Baja     | `getPinStatus` (`maps/ui/composables/usePinColor.ts`) es una regla de dominio con forma de composable.                                                                                                                                                                                                                               |
| M1  | Media    | Dependencias entre módulos por rutas internas: `recommender` → `budgets/infra/dto` y `budgets/domain`; `budgets` → `clients/infra` y `users/infra`; `useBudgetPreload` se usa desde el recomendador solo por autoimportación. AGENTS.md no dice qué dependencias están permitidas, ni que Nitro importe constantes de `app/modules`. |

## Scope

**In:**

- **Herramientas:**
  - devDependencies `vue-tsc` y `@types/google.maps`.
  - Script `"typecheck": "nuxt typecheck"` en `package.json`.
  - Corregir los errores de tipos que ya existían, siempre que solo afecten a tipos. Si alguno obliga a cambiar lógica, se anota en la sección «Decisions» y se deja fuera.
- **Código muerto y configuración (L1, L2, L3):**
  - Borrar `useApi.ts`, `MapLocation.ts` y su export.
  - Quitar de `nuxt.config.ts` las entradas `'~/app/composables'` y `'~/components'`.
- **Lint (L5):**
  - `photos` y `reviews` pasan a ser opcionales, con el mismo valor por defecto.
  - `AiChat.vue` lleva `<!-- eslint-disable-next-line vue/no-v-html -->` y un comentario que remite a DOMPurify.
- **i18n (L6):**
  - Los literales pasan a `shared.es.ts` (`common.logout`, `common.error`) y a `maps.es.ts`, con el mismo texto.
  - Los literales de `useMaps.ts` van en la SPEC 23.
- **Tipos de Google Maps en `MapsView.vue` (L7):**
  - `prospects: Place[]`, `google.maps.*` tipado y solo la rama `location`.
  - Los `any` de `useMaps.ts` van en la SPEC 23.
- **Limpieza menor:**
  - Quitar el `console.error` de `useBudgetPdf.ts` (L8).
  - Mocks con `await import('./mock/…')` dentro de la rama `useMocks` (L9).
  - Corregir los comentarios desfasados (L10).
  - `useMediaQuery` de VueUse en `layouts/dashboard.vue` (L11).
  - Imports por barrel y sin imports redundantes de componentes (L12).
- **Capas:**
  - **C1:** `commercial-management/domain/PlaceInteraction.ts` con los tipos `PlaceInteraction` y `PlaceInteractions` y `buildPlaceInteractions`. El repositorio mapea y el composable deja de importar DTOs.
  - **C2:** `commercial-management/infra/command/` con `CreateInteractionCommand` y `UpdatePlaceStatusCommand`, y su barrel. Se borran los dos `*Dto` equivalentes.
  - **C3:** `buildCommercialListItem` en `maps/domain/PlaceDetail.ts` y `buildBudgetCategory` en `budgets/domain/BudgetCategory.ts`.
  - **C4:** el tipo `Incidents` y `buildIncidents` en `claims/domain/Incident.ts`, siguiendo el patrón de `buildBudgets`.
  - **C5:** `useBudgets` usa `BudgetStatus`. Los dos builders de `BudgetCommercialOption` delegan en uno común.
  - **C6:** `auth/infra/authRepository.ts` con `login(command)` y `logout()` sobre `/api/auth/*`. Las rutas van en `AUTH_API_PATHS`. `useAuth` llama al repositorio.
- **Reglas al dominio:**
  - **D1:** `claims/domain/ClaimRules.ts` con `isDeliveryNoteNumberValid`, `isIncidentDraftComplete` y `validateClaimPhotos`. `validateClaimPhotos` devuelve la misma clave de error que hoy, o `null`. `useClaimFlow` mantiene su API pública.
  - **D2:** `isValidQuantity`, `isValidAmount` e `isValidPercent` pasan a `budgets/domain/BudgetLine.ts`.
  - **D3:** `CLAIM_LIMITS.maxCommentLength = 1000`, que usan el componente y el mock.
  - **D4:** `getPinStatus` pasa a `maps/domain/Place.ts`. `usePinColor` lo importa.
- **API pública de módulos (M1):**
  - `app/modules/budgets/index.ts` expone `BudgetCatalogProduct`, `buildBudgetCatalogProduct`, `BudgetCatalogProductDto` y `useBudgetPreload`.
  - `app/modules/clients/index.ts` y `app/modules/users/index.ts` exponen lo que importa `budgets`.
  - Los módulos consumidores importan solo de esos `index.ts`. `useBudgetPreload` se importa de forma explícita en `useMenuRecommender`.
- **AGENTS.md:**
  - Nueva subsección «Dependencias entre módulos»:
    - permitidas: `recommender → budgets`, `budgets → clients, users`, `auth → users`, y todos → `shared`;
    - siempre a través del `index.ts` raíz del módulo;
    - `server/` puede importar de `app/modules` solo constantes, tipos y mappers puros.
  - `ui/utils/` como carpeta opcional para utilidades de navegador (p. ej. `compressImage`, `pdfToImages`).
  - Mención del script `typecheck`.

**Out of scope (for future specs):**

- Quitar duplicación de paginación, errores, rutas de IA y renovación del token: SPEC 22.
- Partir `useMaps.ts`, `maps/[id].vue`, `commercial-management/[id].vue` y `AiChat.vue`: SPEC 23.
- Cambios de comportamiento detectados en la revisión, que irán en una spec propia:
  - el detalle de gestión comercial busca el lugar solo en la página 1 del listado;
  - presupuestos muestra un toast sin descripción ante un fallo de red (`showError('')`);
  - los toasts de mapas no siguen el formato de `useErrorToast`;
  - `AiChat` no muestra `chat.error`;
  - `fetchRoles` comparte `loading` con la tabla de usuarios.
- Tests unitarios (vitest).
- Mover los códigos `BUDGET_*` de la raíz de i18n a `budgets.errors.*`.

## Data model

Solo se mueven tipos existentes. Los tipos de dominio nuevos tienen la misma forma que el DTO al que sustituyen, para no tocar componentes:

```ts
// commercial-management/domain/PlaceInteraction.ts
export type PlaceInteraction = {
  type: string
  comment: string
  createdAt: string
  commercial: { id: string; name: string; surname: string; email: string }
}
export type PlaceInteractions = {
  place: { id: string; name: string; address: string }
  items: PlaceInteraction[]
}

// commercial-management/infra/command/
export type CreateInteractionCommand = { id: string; type: string; comment: string }
export type UpdatePlaceStatusCommand = { commercialStatus: string }

// claims/domain/ClaimLimits.ts
CLAIM_LIMITS.maxCommentLength // 1000
```

## Implementation plan

1. **Herramientas:**
   - Instalar `vue-tsc` y `@types/google.maps`, y añadir el script `typecheck`.
   - Ejecutarlo y corregir los errores que solo sean de tipos.
   - Comprobación: `pnpm typecheck` termina sin errores, o con los que se hayan anotado en «Decisions».
2. **Código muerto y configuración (L1, L2, L3, L10):**
   - Comprobación: `pnpm build` funciona, y los componentes y composables se siguen autoimportando.
3. **Lint e i18n (L5, L6):**
   - Comprobación: `pnpm lint` termina sin avisos, y el menú, el mapa y los toasts muestran el mismo texto.
4. **Tipos de Google Maps en `MapsView.vue` (L7):**
   - Comprobación: en `/maps` se ven los pines, el círculo de búsqueda y el encuadre igual que antes.
5. **Limpieza menor (L8, L9, L11, L12):**
   - Comprobación: el bundle cliente de producción no contiene `incidentMock`, y el menú lateral se pliega igual al cambiar de ancho.
6. **Capas de `commercial-management` (C1, C2):**
   - Comprobación: el detalle de un lugar lista las interacciones, crea una y cambia el estado.
7. **Mappers y tipos de dominio (C3, C4, C5):**
   - Comprobación: el selector de comerciales en `/maps/[id]`, el catálogo de presupuestos y el listado de incidencias se ven igual.
8. **Repositorio de `auth` (C6):**
   - Comprobación: login, logout y redirección por rol funcionan igual.
9. **Reglas al dominio (D1, D2, D3, D4):**
   - Comprobación: en `/claims`, el albarán no numérico no deja continuar, y los límites de fotos muestran los mismos errores.
   - Comprobación: en presupuestos se siguen descartando las cantidades inválidas.
   - Comprobación: los colores de los pines no cambian.
10. **API pública de módulos y AGENTS.md (M1).**
11. **Pulido:** `pnpm lint`, `pnpm format`, `pnpm typecheck` y `pnpm build`.

## Acceptance criteria

- [ ] `pnpm lint` termina con 0 errores y 0 avisos.
- [ ] `pnpm typecheck` existe y termina sin errores, salvo los anotados en «Decisions».
- [ ] `pnpm build` termina sin errores.
- [ ] No existen `useApi.ts` ni `MapLocation.ts`. `nuxt.config.ts` no referencia `~/app/composables` ni `~/components`.
- [ ] Ningún archivo de `app/modules/*/ui` importa tipos de `*/infra/dto`.
- [ ] `commercialManagementRepository` no devuelve ningún `*Dto`. `infra/dto` no contiene payloads de escritura.
- [ ] Ningún repositorio contiene un `.map(` que construya objetos de dominio sin un `build*`.
- [ ] `useAuth` no llama a `$fetch` directamente.
- [ ] `useClaimFlow.ts` no contiene expresiones regulares ni comparaciones con `CLAIM_LIMITS.*`.
- [ ] `useBudgetLines.ts` no define validadores.
- [ ] El número 1000 del límite de comentario solo aparece en `ClaimLimits.ts`.
- [ ] Ningún import entre módulos distintos apunta a `/infra/`, `/domain/` o `/ui/`: todos entran por el `index.ts` raíz.
- [ ] `grep -rn "console\." app/modules/budgets` no devuelve nada.
- [ ] `MapsView.vue` no contiene `any`.
- [ ] Los textos de L6 están en los archivos `*.es.ts` y se ven igual.
- [ ] El bundle cliente de producción con `useClaimMocks=false` no incluye el contenido de `incidentMock.ts`.
- [ ] Prueba manual (admin y comercial): login y logout, `/clients`, `/products`, `/users` (crear, editar y cambiar contraseña), `/maps` y el detalle de un lugar, `/maps/blacklist`, `/commercial-management` y su detalle, `/budgets` y `/budgets/new` (con PDF), `/incidents` y su detalle con comentarios, `/claims` de principio a fin con mocks, y `/recommender` con una carta de prueba. Sin errores en consola ni diferencias visibles.
- [ ] AGENTS.md documenta las dependencias permitidas entre módulos, `ui/utils/` y el script `typecheck`.

## Decisions

- **Sí:** tres specs en lugar de una. Cada una se revisa y se prueba por separado, y el riesgo crece de una a la siguiente.
- **Sí:** solo refactor sin cambio de comportamiento. Los fallos detectados se documentan y van a otra spec.
- **Sí:** `vue-tsc` y un script `typecheck`. No hay tests, así que el compilador es la red de seguridad más barata para mover tipos y archivos.
- **No:** vitest en este refactor. Supone otra dependencia y más alcance. Se valorará cuando las reglas estén en el dominio.
- **Sí:** `@types/google.maps` en lugar de un tipo propio. Son los tipos oficiales y no añaden código en tiempo de ejecución.
- **Sí:** tipos de dominio con la misma forma que el DTO en C1. Cumplen la regla de oro sin tocar componentes. Simplificarlos no aporta nada ahora.
- **Sí:** `index.ts` raíz por módulo para las dependencias entre módulos. AGENTS.md ya prevé exportaciones públicas, y así la dependencia queda visible y acotada.
- **No:** prohibir que `server/` importe de `app/modules`. Comparten límites y rutas con una sola fuente de verdad. Se documenta qué se puede importar.
- **No:** mover los códigos `BUDGET_*` a `budgets.errors.*`. Cambia claves que `showError(errorCode)` resuelve hoy en la raíz. Se decide con el helper de errores de la SPEC 22.
- **Fuera (error de `typecheck` que exige cambiar lógica):** `incidentRepository.ts:51` llama a `incidentMock.updateIncidentStatus(id, command)` sin el tercer argumento, `currentUser`. Con mocks, tras cambiar el estado, los comentarios propios salen con autor vacío. Pasar `mockAuthor()` cambia lo que devuelve el mock, así que se deja para la spec de cambios de comportamiento.
- **No:** pasar las cargas de `onMounted` a `useAsyncData`. Es coherente en todas las páginas, evita problemas de hidratación y no hay SSR de datos que ganar.

## Risks

| Risk                                                             | Mitigation                                                                                            |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `typecheck` destapa muchos errores previos                       | Se corrigen solo los de tipos. Si alguno exige cambiar lógica, se anota y se deja fuera.              |
| Quitar una entrada de `components`/`imports` rompe un autoimport | Las carpetas no existen. El paso 2 se comprueba con `pnpm build` y navegando por todas las pantallas. |
| El import dinámico de los mocks cambia el orden de carga         | Solo se ejecuta con el flag activo y dentro de funciones `async` que ya existen.                      |
| Mover reglas de `useClaimFlow` cambia algún mensaje de error     | `validateClaimPhotos` devuelve exactamente las mismas claves. Se prueba cada límite a mano.           |

## What is **not** in this spec

- Duplicación de paginación, errores, rutas de IA y sesión (SPEC 22).
- Partir `useMaps.ts` y las páginas de detalle (SPEC 23).
- Cualquier cambio de comportamiento: página 1 del detalle comercial, toast vacío en presupuestos, toasts de mapas, error del chat y `loading` de roles.
- Tests unitarios.
