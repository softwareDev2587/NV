# SPEC 23 — Refactor (3/3): partir `useMaps`, las páginas de detalle y `AiChat`

> **Status:** aprobado
> **Depends on:** SPEC 21, SPEC 22
> **Date:** 2026-11-10
> **Objective:** Dividir `useMaps.ts`, las páginas `maps/[id].vue` y `commercial-management/[id].vue` y el componente `AiChat.vue` en piezas de una sola responsabilidad, de forma que las páginas solo compongan componentes, sin cambiar ningún comportamiento.

## Why this spec exists

AGENTS.md dice que las páginas solo componen componentes y que los componentes delegan la lógica en composables. La revisión de arquitectura del 2026-11-10 (ver SPEC 21) encontró cuatro excepciones:

| Id  | Gravedad | Hallazgo                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Media    | `maps/ui/composables/useMaps.ts` (321 líneas) mezcla cuatro cosas: el estado del mapa sincronizado con la URL (10-48), la geocodificación y la geolocalización con `window.google` (50-142), la búsqueda de prospectos (144-169) y el detalle de un lugar con sus asignaciones y comerciales (171-289). `maps/[id].vue` solo usa el detalle, pero también monta la lectura de la URL y el `onMounted` de búsqueda (291-295). |
| G2  | Alta     | `useMaps.ts` gestiona los errores distinto que el resto de la app. Usa 8 `console.*`, hace toasts a mano con el título literal `'Error'`, copia el mismo `catch` 3 veces y usa `any` (`:53,56,76,79`). Además, `searchProspects` y `getPlaceDetail` silencian los errores.                                                                                                                                                   |
| G3  | Media    | `pages/(dashboard)/maps/[id].vue` (272 líneas) contiene reglas y acciones: el permiso `canManageClient` (puntuación ≥ 90 o rol), validar o rechazar el cliente, desasignar, añadir o quitar de la blacklist con toast y navegación, y el cuerpo del analizador de reseñas. También pinta en línea las tarjetas de blacklist y del analizador.                                                                                |
| G4  | Media    | `pages/(dashboard)/commercial-management/[id].vue` calcula el estado y el comercial del lugar a partir del listado, genera el id de la interacción (`crypto.randomUUID()`) y tiene dos `catch {}` vacíos (`:101-123`).                                                                                                                                                                                                       |
| G5  | Baja     | `ai/ui/components/AiChat.vue:52-131` mezcla el `Chat` de `@ai-sdk/vue`, el transporte, el desplazamiento automático y el renderizado saneado. El módulo `ai` no tiene composables.                                                                                                                                                                                                                                           |

## Scope

**In:**

- **`useMaps` (G1):** se divide en tres composables de `maps/ui/composables/`. `useMaps.ts` se elimina.
  - `useGeocoding.ts`: geocodificación, geocodificación inversa y geolocalización. Concentra el acceso a `window.google`, con tipos de `@types/google.maps` (instalado en la SPEC 21).
  - `useMapsSearch.ts`: centro, zoom, radio y su sincronía con la URL; los prospectos, el prospecto resaltado y la búsqueda. Contiene el `onMounted` que busca si la URL trae `lat` y `lng`.
  - `usePlaceDetail.ts`: detalle del lugar, asignación de comercial (por el admin o el propio comercial), asignación de cliente y listado de comerciales.
  - `MapsProspection.client.vue` (hoy el único consumidor de `useMaps` junto a `maps/[id].vue`) usa `useMapsSearch`. `maps/[id].vue` usa `usePlaceDetail`.
- **Errores de mapas (G2):**
  - Un helper privado `notifyMapsError(err, fallbackKey)` sustituye los tres `catch` copiados. Pinta exactamente el mismo toast que hoy: título «Error» (ya con la clave `common.error` de la SPEC 21), la descripción `errorCode || message || t(fallbackKey)` y color `error`.
  - Se quitan los `console.*`.
  - Los literales que quedan en `useMaps` pasan a `maps.es.ts`.
  - `searchProspects` y `getPlaceDetail` siguen sin mostrar toast: hoy no lo hacen, y mostrarlo cambiaría el comportamiento.
  - Sin `any`.
- **Página `maps/[id].vue` (G3):**
  - `usePlaceDetail` incorpora `canManageClient`, `hasMatchCandidate`, `validateClient`, `rejectClient`, `unassignCommercial` y `reviewAnalyzerBody`.
  - Nuevo `PlaceBlacklistCard.vue`, con el botón, el modal de confirmación y las acciones de añadir y quitar. Mantiene el mismo toast y la misma navegación.
  - Nuevo `PlaceReviewAnalyzer.vue`, que envuelve `AiChat` con el endpoint y el cuerpo actuales.
  - La página solo obtiene el id, llama a `getPlaceDetail` en `onMounted` y compone los componentes.
- **Página `commercial-management/[id].vue` (G4):**
  - `useCommercialPlaceDetail` incorpora `currentStatus`, `currentCommercial` y `googleMapsUrl`, la generación del id en `createInteraction` y la recarga del listado tras cambiar el estado.
  - Las alternativas de los `catch` vacíos se conservan dentro del composable, que ya muestra el error con `showError`.
  - El cálculo sigue usando el listado cargado, como hoy.
- **`AiChat` (G5):**
  - Nuevo `ai/ui/composables/useAiChat.ts`, que recibe `endpoint` y `body`. Expone los mensajes, el estado, `send`, el desplazamiento y `renderMarkdown` (DOMPurify).
  - `AiChat.vue` queda como vista.
  - `chat.error` sigue sin mostrarse.
- **Documentación:** el `docs/*-flujo-funcional.md` no cambia, porque el comportamiento es el mismo. AGENTS.md no cambia.

**Out of scope (for future specs):**

- Cambios de comportamiento detectados en la revisión, que van en una spec propia:
  - buscar el lugar del detalle comercial fuera de la página 1 del listado;
  - mostrar toast en `searchProspects` y `getPlaceDetail`;
  - pasar los toasts de mapas a `useErrorToast`, que añade `closeIcon` y traduce `errorCode`;
  - mostrar `chat.error` en `AiChat`.
- Partir `useMenuRecommender.ts`: su tamaño está justificado. Como mucho, más adelante se sacaría `useRecommenderPhotos`.
- Separar la semilla de `incidentMock.ts`: es un archivo temporal.
- `loading` propio de `fetchRoles` en `useUsers`.

## Data model

No introduce datos nuevos. Reparte el estado que ya existe:

```ts
// maps/ui/composables/
useGeocoding(): { geocode, reverseGeocode, geolocate }
useMapsSearch(): { center, zoom, radius, prospects, loading, hasSearched, userLocation,
                   searchQuery, hoveredProspectId, searchProspects }
usePlaceDetail(): { selectedPlace, loadingDetail, loadingAssignment, loadingClient,
                    commercials, loadingCommercials, getPlaceDetail, adminAssignCommercial,
                    selfAssignCommercial, unassignCommercial, toggleClientAssignment,
                    fetchCommercials, canManageClient, hasMatchCandidate, validateClient,
                    rejectClient, reviewAnalyzerBody }

// ai/ui/composables/useAiChat.ts
useAiChat({ endpoint, body }): { chat, send, renderMarkdown, scrollContainer }
```

Los nombres que ya existen en `useMaps` se conservan. Solo se añaden los que salen de las páginas.

## Implementation plan

1. **`useGeocoding`:**
   - Extraer la geocodificación de `useMaps`, con tipos y sin `console.*`. `useMaps` pasa a usarlo.
   - Comprobación: «Mi ubicación» y buscar por dirección en `/maps` funcionan igual.
2. **`useMapsSearch`:**
   - Extraer el estado del mapa, la URL y la búsqueda. Migrar `MapsProspection.client.vue`.
   - Comprobación: abrir `/maps?lat=…&lng=…` busca automáticamente. Mover el mapa y buscar actualiza la URL.
3. **`usePlaceDetail` con `notifyMapsError`:**
   - Extraer el detalle y las asignaciones. Migrar `maps/[id].vue`. Borrar `useMaps.ts`.
   - Comprobación: asignar y desasignar comercial (admin y comercial), y asignar cliente. Forzando un error del backend, el toast se ve igual que antes.
4. **Reglas de la página del lugar a `usePlaceDetail`:** `canManageClient`, validar o rechazar cliente y `reviewAnalyzerBody`.
   - Comprobación: un comercial con un lugar de puntuación 85 no ve la gestión de cliente; con 90, sí.
5. **`PlaceBlacklistCard.vue` y `PlaceReviewAnalyzer.vue`:**
   - Comprobación: añadir a la blacklist navega igual y muestra el mismo toast. Desde `/maps/blacklist`, quitar funciona igual. El analizador responde.
6. **`commercial-management/[id].vue` → `useCommercialPlaceDetail`:**
   - Comprobación: cambiar el estado recarga y muestra el toast. Crear una interacción la añade al historial.
7. **`useAiChat`:**
   - Comprobación: el analizador de reseñas responde con markdown saneado y se desplaza al final.
8. **Pulido:** `pnpm lint`, `pnpm format`, `pnpm typecheck` y `pnpm build`.

## Acceptance criteria

- [ ] `app/modules/maps/ui/composables/useMaps.ts` no existe.
- [ ] Existen `useGeocoding.ts`, `useMapsSearch.ts` y `usePlaceDetail.ts`.
- [ ] `window.google` solo aparece en `useGeocoding.ts` y en `MapsView.vue`.
- [ ] `grep -rnE "console\.|: any|as any" app/modules/maps` no devuelve nada.
- [ ] `maps/[id].vue` no contiene `toast.add`, `router.push` ni la comparación con 90.
- [ ] `commercial-management/[id].vue` no contiene `crypto.randomUUID`, `catch` ni `toast.add`.
- [ ] `maps/[id].vue` y `commercial-management/[id].vue` tienen menos de 150 líneas cada una.
- [ ] `AiChat.vue` no instancia `Chat` ni `DefaultChatTransport`: lo hace `useAiChat`.
- [ ] Abrir `/maps/[id]` no dispara la búsqueda de prospectos.
- [ ] Abrir `/maps?lat=…&lng=…` sí la dispara.
- [ ] Los toasts de error y éxito de mapas, blacklist y gestión comercial tienen el mismo título, descripción y color que antes.
- [ ] Un comercial ve la gestión de cliente solo con puntuación ≥ 90. Un admin la ve siempre, como hoy.
- [ ] `pnpm lint`, `pnpm typecheck` y `pnpm build` terminan sin errores.
- [ ] Prueba manual en `/maps`, `/maps/[id]` (admin y comercial), `/maps/blacklist` y `/commercial-management/[id]`: sin diferencias visibles ni errores en consola.

## Decisions

- **Sí:** tres composables por responsabilidad. `[id]` deja de cargar el estado del mapa que no usa, y cada pieza se puede leer en una pantalla.
- **No:** convertir `useMapsSearch` en estado global con `useState`. Hoy cada página crea su propio estado y compartirlo cambiaría el comportamiento al volver atrás.
- **Sí:** `notifyMapsError` privado del módulo, que reproduce el toast actual. Pasar a `useErrorToast` cambia lo que se ve (`closeIcon` y traducción) y va en la spec de comportamiento.
- **Sí:** mantener el cálculo de estado del detalle comercial sobre el listado. Arreglar la página 1 requiere confirmar con backend un endpoint de detalle.
- **No:** partir `useMenuRecommender` ni `useClaimFlow` aquí. El primero es coherente. El segundo ya adelgaza con las SPEC 21 y 22.

## Risks

| Risk                                                                | Mitigation                                                                                                                                  |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| El `onMounted` de búsqueda se queda en un composable que use `[id]` | Solo vive en `useMapsSearch`, que `[id]` no usa. Hay un criterio de aceptación específico.                                                  |
| Separar el estado rompe la reactividad entre el mapa y la lista     | `MapsProspection.client.vue` y sus hijos reciben el estado de una sola llamada a `useMapsSearch`. Se prueba el resaltado al pasar el ratón. |
| Mover la blacklist cambia la navegación                             | Se copian la misma ruta y la misma query, y se prueba desde el mapa y desde `/maps/blacklist`.                                              |

## What is **not** in this spec

- Cualquier cambio de comportamiento: página 1 del detalle comercial, toasts de búsqueda y detalle, formato de los toasts de mapas, error del chat y `loading` de roles.
- Partir `useMenuRecommender`, `useClaimFlow` o `incidentMock.ts`.
- Tests unitarios.
