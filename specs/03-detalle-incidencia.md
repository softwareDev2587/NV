# SPEC 03 — Detalle de incidencia con cambio de estado y modal de fotos

> **Status:** aprobada
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-10-10
> **Objective:** Construir la vista detalle `/incidents/[id]` según los diseños de `design-references/`, con actualización de estado para admin y modal con slider para ampliar las fotos.

## Why this spec exists

El listado (SPEC 02) permite localizar la incidencia, pero falta la pantalla donde el equipo consulta producto, motivo, descripción y fotos, y resuelve el estado. Los diseños cubren exactamente el caso acordado (una incidencia = un producto).

## Scope

**In:**

- Página `/incidents/[id]` (layout `dashboard`, roles admin y comercial) que sustituye el placeholder de SPEC 02.
- Toolbar con botón atrás (patrón de `commercial-management/[id]`) y cabecera con n.º de incidencia, título 'Detalle de incidencia', subtítulo y tag de estado.
- Card superior de 4 celdas: n.º de incidencia, n.º de albarán, fecha de creación (formato largo) y hora de registro («10:34 h»).
- Columna principal: 'Producto afectado' (icono, nombre, referencia y cantidad afectada) e 'Información de la incidencia' (razón con etiqueta del catálogo, descripción e imágenes adjuntas con nombre y peso).
- Columna lateral: 'Detalles del cliente' (iniciales, nombre, razón social, referencia, email y teléfono) y 'Estado de la incidencia' (estado actual + select + botón «Guardar estado» solo para admin, con toast de éxito).
- Endpoint de estado privado: la llamada viaja con el Bearer que `$api` inyecta; un `401` refresca o cierra sesión (plugin) y un `403`/`400` se muestran con toast sin alterar el estado mostrado.
- Modal 'Imagen adjunta' con slider (`UModal` + `UCarousel` de Nuxt UI, aceptando su apariencia y controles nativos): nombre de archivo, contador «N de M» y navegación por teclado (←, → y Escape).
- Estados de carga (spinner) y error (toast `INCIDENT_NOT_FOUND` y vuelta al listado).
- Formatters `es-ES`: fecha larga («9 de octubre de 2026»), hora («10:34 h») y peso («1,8 MB»).
- i18n `incidents.detail.*` en `claims.es.ts`.
- Responsive (columnas apiladas en móvil como el diseño) y claro/oscuro.
- Verificación de interfaz con el MCP de Playwright.

**Out of scope (for future specs):**

- Edición de descripción, producto o fotos; añadir o eliminar imágenes.
- Historial de cambios de estado y comentarios internos.
- Notificaciones/emails al cliente.
- Backend real.
- Badge de pendientes y KPIs.

## Data model

Esta spec no introduce estructuras de dominio nuevas: consume `IncidentDetail` y `IncidentPhoto` de SPEC 02 y el comando `UpdateIncidentStatusCommand`. El único estado nuevo es local de UI: modal abierto y foto activa (`selectedPhotoIndex`).

## Implementation plan

1. Añadir `formatDateLong` y `formatTime` a `app/modules/shared/utils/date.ts` y `formatFileSize` a `app/modules/shared/utils/fileSize.ts`; extender i18n con `incidents.detail.*`.
2. Crear `useIncidentDetail.ts`: carga por `id` de ruta, `loading`/`saving`, `updateStatus` contra `incidentRepository`, `canUpdateStatus` (`useAuth().isAdmin`) y mapeo de errores a `incidents.errors.<code>`.
3. Crear `IncidentDetailSummary.vue` (card de 4 celdas) y `IncidentDetailProduct.vue` (producto + cantidad afectada).
4. Crear `IncidentDetailInfo.vue` (razón, descripción e imágenes con peso y botón de ampliar) y `IncidentDetailClientCard.vue`.
5. Crear `IncidentDetailStatusCard.vue` (estado actual, select, guardar; lectura para comercial) reutilizando `IncidentStatusBadge`; toast al guardar.
6. Crear `IncidentPhotosModal.vue` (`UModal` + `UCarousel`, contador, flechas, teclado) y conectar su apertura desde la miniatura pulsada con su índice.
7. Sustituir el placeholder `(dashboard)/incidents/[id].vue` por la página real: toolbar con botón atrás, cabecera, grid responsive y enganche del composable. Verificación MCP intermedia con admin (carga, datos, estado y modal).
8. Verificación MCP completa: admin/comercial, persistencia del estado al volver al listado, modal (índice inicial, flechas, contador, teclado, cierre), móvil, claro/oscuro e id inexistente.
9. Pulir: `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] `/incidents/{id}` muestra spinner de carga y después todos los datos del detalle.
- [ ] La card superior muestra 4 celdas: n.º de incidencia, n.º de albarán, fecha larga y hora («hh:mm h»).
- [ ] 'Producto afectado' muestra nombre, «Referencia: {ref}» y cantidad afectada con singular/plural correcto («1 unidad», «2 unidades»).
- [ ] La razón se pinta con la etiqueta en español del catálogo `claims.reasons.*`.
- [ ] La descripción respeta los saltos de párrafo.
- [ ] 'Imágenes adjuntas (N)' lista todas las fotos con miniatura, nombre y peso en `es-ES`; el botón de ampliar abre el modal en esa foto.
- [ ] 'Detalles del cliente' muestra iniciales, nombre, razón social, referencia, email (`mailto:`) y teléfono (`tel:`).
- [ ] Como admin, select + «Guardar estado» actualizan el tag y muestran toast de éxito; al volver al listado, la fila refleja el nuevo estado.
- [ ] Como comercial, la card de estado solo muestra el estado actual (sin select ni botón).
- [ ] El modal muestra 'Imagen adjunta' + nombre de archivo y contador «N de M», permite navegar entre las fotos con los controles del carrusel y cierra con X, Escape y clic fuera; ←/→ navegan.
- [ ] Un `id` inexistente muestra toast de error y vuelve al listado.
- [ ] Sin sesión, `/incidents/{id}` redirige a `/login`; con rol no permitido, a `/` (middleware).
- [ ] En móvil las columnas se apilan como el diseño, sin desbordes.
- [ ] Claro/oscuro correctos y consola sin errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** botón atrás en la toolbar (patrón existente), sin breadcrumb, aunque el diseño lo muestre.
- **Sí:** transiciones de estado libres (cualquier estado → cualquier estado) con toast de éxito, como gestión comercial; se descarta el mensaje inline del diseño.
- **Sí:** solo admin actualiza el estado; comercial ve la card en modo lectura. El endpoint es privado: la llamada lleva el Bearer que inyecta `$api` y el backend devolverá `401`/`403` cuando corresponda (con toast de error en la UI).
- **Sí:** n.º de albarán como cuarta celda de la card superior, aunque no esté en el diseño, por trazabilidad con el flujo público.
- **Sí:** modal con `UCarousel` de Nuxt UI tal cual: se aceptan su apariencia y controles nativos aunque no repliquen el contrato visual del diseño. Dentro de `UModal` con título y nombre de archivo, contador «N de M» y teclado ←/→/Escape.
- **Sí:** fecha larga y hora con formatters nuevos en `shared/utils`; el listado mantiene `formatDate` corto, como usuarios.
- **No:** chip «Datos de ejemplo», pie «Registro de incidencia · Nicolás y Valero» y badge del menú: son anotaciones del mockup o quedaron fuera de alcance.
- **No:** edición de contenido, historial de estados y comentarios.

## Risks

| Risk                                              | Mitigation                                                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| El carrusel se aleja visualmente del diseño       | Aceptado por decisión: se usa `UCarousel` tal cual, sin replicar el acabado del mockup                       |
| Imágenes pesadas en el modal                      | Se reutilizan dos JPG de `public/` con `loading="lazy"` y miniaturas; compresión futura si hiciera falta     |
| El rol comercial vea controles de estado          | `canUpdateStatus` centralizado en el composable + verificación MCP explícita con ambos roles                 |
| El estado solo persiste en memoria (mock)         | Aceptado y documentado; al integrar backend pasa a persistencia real                                         |
| El backend real gestione de otra forma el 401/403 | Contrato fijado en `docs/claims-endpoints.md`; `$api` ya refresca el token ante 401 y cierra sesión si falla |

## What is **not** in this spec

- Edición de datos, fotos o descripción.
- Historial de estados, comentarios y notificaciones.
- Backend real.
- Badge de pendientes y KPIs.
