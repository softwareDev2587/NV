# SPEC 01 — Flujo público de reclamación de incidencias

> **Status:** Implemented
> **Depends on:** —
> **Date:** 2026-10-02
> **Objective:** Implementar un flujo público de reclamación accesible en `/claims` con 4 pasos (verificar albarán, seleccionar productos, describir incidencias con fotos y confirmar) usando mocks y la arquitectura DDD del proyecto.

## Why this spec exists

El cliente recibirá un QR en cada entrega que debe abrir una zona pública sin sesión. El backend aún no existe, así que se definen contrato, tipados y mocks aislados para que la integración futura sea un cambio de adaptador, no un refactor.

## Scope

**In:**

- Ruta pública `/claims` (`app/pages/(public)/claims.vue`), sin sesión, registrada en `publicRoutes`.
- Layout `claim` con header (logo NyV + `UColorModeButton`) y footer de contacto, columna centrada de ~640px, adaptativos a claro/oscuro.
- Stepper de 3 segmentos con etiqueta `PASO X DE 3` (la pantalla de éxito no lo muestra).
- Paso 1: input de albarán, botón `Siguiente` deshabilitado hasta escribir, verificación mock y card de error roja con botones `tel:` y `mailto:`.
- Paso 2: listado de productos mock, selección múltiple con `UCheckbox`, mínimo 1, contador en el CTA y estilo de card seleccionada.
- Paso 3: una card por producto seleccionado con descripción obligatoria y hasta 3 fotos por producto (`image/*`, máx 10 MB), CTA `Enviar reclamación` habilitado solo con todas las descripciones rellenas.
- Paso 4: confirmación con `N.º DE SEGUIMIENTO` mock y `Volver al inicio` que resetea el flujo.
- Módulo `claims` con capas `domain/`, `infra/` (dto, queries, command, apiPaths, repository + mock adapter) y `ui/` (composable y componentes), según `AGENTS.md`.
- i18n `claims.es.ts` con todos los copy del diseño y registro en `i18n/locales/es.ts`.
- Modo claro/oscuro completo en todas las pantallas.
- Verificación de la interfaz con el MCP de Playwright: albarán válido e inválido, selección, fotos, envío y modo claro/oscuro.

**Out of scope (for future specs):**

- Integración con backend real y contrato definitivo de endpoints.
- Token de sesión devuelto por el paso 1 (se valorará a futuro).
- Persistencia del flujo al refrescar (sessionStorage, query params).
- Lectura/generación del QR y prerrelleno del albarán.
- Suite de tests E2E/automatizados en el repo (Playwright Test, CI): la verificación con MCP es interactiva y no genera ficheros de test.
- Panel interno de gestión de reclamaciones y notificaciones por email.

## Data model

```ts
// domain/ClaimProduct.ts
export type ClaimProduct = {
  id: string
  name: string
  reference: string
  units: number
}

// domain/ClaimReceipt.ts
export type ClaimReceipt = {
  trackingNumber: string
}
```

```ts
// infra/dto/deliveryNoteDto.ts
export type DeliveryNoteDto = {
  deliveryNoteNumber: string
  products: Array<{ id: string; name: string; reference: string; units: number }>
}

// infra/dto/claimReceiptDto.ts
export type ClaimReceiptDto = { trackingNumber: string }
```

```ts
// infra/queries/VerifyDeliveryNoteQuery.ts
export type VerifyDeliveryNoteQuery = { deliveryNoteNumber: string }

// infra/command/SubmitClaimCommand.ts
export type SubmitClaimCommand = {
  deliveryNoteNumber: string
  items: Array<{ product: ClaimProduct; description: string; photos: File[] }>
}
```

```ts
// ui/composables/useClaimFlow.ts — estado del flujo (en memoria)
type ClaimStep = 1 | 2 | 3 | 4
type IncidentDraft = { description: string; photos: File[] }
// estado: step, deliveryNoteNumber, products, selectedProductIds,
// incidentDrafts (Record<productId, IncidentDraft>), loading, hasError
```

Catálogo mock (fijo para todo albarán válido), tomado del diseño:

| id  | name                            | reference | units |
| --- | ------------------------------- | --------- | ----- |
| 1   | Aceite de oliva virgen extra 5L | AOV-500   | 4     |
| 2   | Jamón ibérico de cebo loncheado | JB-100    | 10    |
| 3   | Queso manchego curado 3kg       | QMC-300   | 2     |
| 4   | Anchoas del Cantábrico 00       | ANC-050   | 12    |

Reglas: albarán vacío o que empiece por `0` → `DELIVERY_NOTE_NOT_FOUND`; `RMA-` + 6 dígitos aleatorios para el justificante.

## Implementation plan

Cada paso de UI se verifica con el MCP de Playwright sobre `pnpm dev` antes de continuar.

1. Crear `app/modules/claims/ui/claims.es.ts` con los copy del diseño y registrarlo en `i18n/locales/es.ts`.
2. Crear `app/layouts/claim.vue` (header con `CompanyLogo` + `UColorModeButton`, `<slot/>` en columna `max-w-2xl`, footer con teléfono/email) y `app/pages/(public)/claims.vue` con placeholder y `definePageMeta({ layout: 'claim' })`. Añadir `/claims` a `publicRoutes` en `app/middleware/auth.global.ts`.
3. Crear capa `domain/` (`ClaimProduct`, `ClaimReceipt` + builders) e `infra/` (dto, `VerifyDeliveryNoteQuery`, `SubmitClaimCommand`, `claimsApiPaths.ts`, barrel `index.ts`).
4. Crear `infra/claimRepository.ts` con `verifyDeliveryNote` y `submitClaim`, y `infra/mock/claimMock.ts` (retardos simulados, catálogo, regla del `0`, RMA). Activar mock con `runtimeConfig.public.useClaimMocks`.
5. Crear `ui/composables/useClaimFlow.ts` (máquina de estados, validaciones `canContinueStep1/2`, `canSubmit`, acciones `verifyDeliveryNote`, `toggleProduct`, `goToStep`, `submitClaim`, `reset`).
6. Crear `ClaimStepper.vue` (3 segmentos + `PASO X DE 3`) y `ClaimStepDeliveryNote.vue` con su estado de error y card roja con `tel:+34968863034` y `mailto:nicolasyvalero@nicolasyvalero.es`. Verificación MCP: `Siguiente` deshabilitado en vacío, card roja con albarán que empieza por `0`, y paso al 2 con albarán válido.
7. Crear `ClaimStepProducts.vue` y `ClaimProductCard.vue` (borde/fondo de selección, `UCheckbox`) con CTA `Continuar (N artículos)`. Verificación MCP: selección cambia estilos y contador; CTA deshabilitado sin selección.
8. Crear `ClaimStepIncidents.vue` y `ClaimIncidentForm.vue` (textarea, `Adjuntar foto` con `accept="image/*"`, miniaturas con botón de quitar, límites 3 y 10 MB). Verificación MCP: una card por producto y `Enviar` deshabilitado hasta completar descripciones.
9. Crear `ClaimStepSuccess.vue` (check verde, tracking y `Volver al inicio` con reset) y conectar la composición completa en `claims.vue`. Verificación MCP: envío mock devuelve `RMA-XXXXXX` y el reset vuelve al paso 1.
10. Recorrer el flujo completo con el MCP de Playwright sobre `pnpm dev` (paso 1→4, reset, enlaces `Volver`, claro y oscuro) y comprobar que no hay errores en la consola del navegador.
11. Pulir: enlaces `Volver` conservando datos, limpiar error al editar el albarán, deselección que descarta borrador, `robots: noindex`, `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [x] Un visitante anónimo abre `/claims` y no es redirigido a `/login`.
- [x] Header muestra logo y botón de tema; todo el flujo se ve correctamente en claro y oscuro.
- [x] Footer muestra `NICOLÁS Y VALERO S.R.L.`, teléfono y email enlazados.
- [x] `Siguiente` está deshabilitado con el input vacío.
- [x] Un albarán que empieza por `0` muestra la card roja con botones de teléfono y email.
- [x] Editar el albarán oculta el error y reactiva `Siguiente`.
- [x] Un albarán válido pasa al paso 2 y lista los 4 productos mock con referencia y unidades.
- [x] Seleccionar una card cambia borde/fondo y marca el checkbox; el CTA muestra `Continuar (N artículos)` con singular/plural correcto.
- [x] Sin ningún producto seleccionado, `Continuar` está deshabilitado.
- [x] El paso 3 pinta una card por producto seleccionado y `Enviar reclamación` está deshabilitado hasta rellenar todas las descripciones.
- [x] `Adjuntar foto` acepta `image/*`, bloquea más de 3 fotos y ficheros de más de 10 MB, y permite quitar miniaturas.
- [x] Enviar llama al mock y muestra el paso 4 con un `RMA-XXXXXX` generado.
- [x] `Volver al inicio` regresa al paso 1 sin datos; `Volver` en pasos 2 y 3 conserva el estado.
- [x] La verificación con Playwright MCP recorre el flujo completo (válido e inválido) sin errores en la consola del navegador.
- [x] `pnpm lint` termina sin errores.

## Decisions

- **Sí:** una sola ruta `/claims` con estado en memoria. El flujo es efímero y sin backend; descartado una ruta por paso por la persistencia que exigiría.
- **Sí:** route group `(public)` y alta en el array `publicRoutes` existente. Descartado refactorizar el guard a `to.meta.public` (más cambio compartido del necesario).
- **Sí:** adaptador mock dentro del repositorio con flag `public.useClaimMocks`. Descartadas rutas Nitro (el `$api` apunta al backend externo) y datos mock en componentes (mezclan capas).
- **Sí:** `FormData` multipart con `deliveryNoteNumber`, `items` (JSON `[{ productId, description }]`) y campo repetido `photos_<productId>` por fichero. Contrato provisional hasta acoplar backend.
- **Sí:** header y footer adaptativos al tema (decisión del cliente) aunque el diseño los muestre siempre negros.
- **Sí:** fotos opcionales; solo la descripción es obligatoria.
- **Sí:** deseleccionar un producto descarta su borrador de incidencia.
- **No:** zod en este flujo; las validaciones son `required` simples. Se usará si aparecen reglas compuestas.
- **No:** persistencia en sessionStorage/query params.
- **No:** token en el paso 1 (a valorar con backend).
- **Sí:** verificación de interfaz con el MCP de Playwright (interactiva, sobre `pnpm dev`, sin ficheros de test).
- **No:** Playwright Test / suite E2E en el repo. No hay infraestructura de tests y el backend es mock; se valorará al acoplar backend.

## Risks

| Risk                                                  | Mitigation                                                                          |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------- |
| El contrato de `FormData` cambie al llegar el backend | Aislado en `claimRepository`, DTOs y paths; sin cambios en UI ni composable         |
| La regla demo "empieza por 0" llegue a producción     | Vive solo en `claimMock.ts` y su copy en i18n; se elimina al desactivar el flag     |
| Memoria con fotos de 10 MB × 3 × N productos          | Límite por fichero y máximo 3 por producto; compresión futura si hiciera falta      |
| Ruta pública sin rate limiting                        | Endpoint de verificación con validación/token en backend en la spec de acoplamiento |

## What is **not** in this spec

- Backend real, contrato definitivo y token del paso 1.
- Persistencia al refrescar y prerrelleno por query.
- Gestión interna de incidencias y notificaciones.
- Suite de tests E2E automatizados (la verificación interactiva con Playwright MCP sí está incluida).

Cada uno de esos puntos, si llega, irá en su propia spec.
