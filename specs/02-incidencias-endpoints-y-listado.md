# SPEC 02 — Incidencias privadas: contrato mock y vista listado

> **Status:** aprobada
> **Depends on:** SPEC 01
> **Date:** 2026-10-10
> **Objective:** Definir el contrato mock de los tres endpoints de incidencias (listado con filtros, detalle y actualización de estado) y construir la vista listado `/incidents` con filtros por columna, accesible desde el menú para admin y comercial.

## Why this spec exists

El flujo público de reclamaciones (SPEC 01) ya registra reclamaciones, pero el equipo no tiene forma de verlas desde la zona privada. Esta spec define la unidad **incidencia** (una por producto reclamado) y el contrato mock de los tres endpoints que consumirá el panel privado, de modo que al llegar el backend solo cambie el adaptador del repositorio. La vista detalle se aborda en SPEC 03.

## Scope

**In:**

- Unidad de dominio **incidencia**: `Incident` (fila de listado), `IncidentDetail`, `IncidentPhoto` e `IncidentStatus`, con builders en `app/modules/claims/domain/`.
- Infra: DTOs, `IncidentsQuery`, `UpdateIncidentStatusCommand`, paths nuevos en `claimsApiPaths.ts` y `incidentRepository.ts` con adaptador mock bajo `public.useClaimMocks`.
- Mock `incidentMock.ts`: semilla de 14 incidencias, filtros y paginación resueltos en el mock, detalle por id y mutación de estado en memoria.
- Contrato de `GET /claims/incidents`, `GET /claims/incidents/{id}` y `PUT /claims/incidents/{id}/status`, documentado en `docs/claims-endpoints.md`.
- Vista listado `/incidents` (layout `dashboard`, roles admin y comercial): filtros por todas las columnas, tabla, paginación de 10 y tag de estado.
- Placeholder de `/incidents/[id]` para que la navegación del listado funcione; la vista real es SPEC 03.
- Opción 'Incidencias' en el menú lateral, visible para admin y comercial.
- i18n: clave `incidents` en `claims.es.ts` y `sideBar.incidents` en `shared.es.ts`.
- Modo claro/oscuro y responsive.
- Verificación de interfaz con el MCP de Playwright (interactiva, sin ficheros de test).

**Out of scope (for future specs):**

- Vista detalle y modal de ampliación de fotos (SPEC 03).
- KPIs, badge de pendientes en el menú y exportaciones.
- Conexión del mock con el flujo público: la semilla es independiente.
- Backend real, notificaciones/emails e historial de cambios de estado.
- Suite de tests E2E en el repo.

## Data model

Estados: códigos estables del contrato + etiqueta i18n.

| Código        | Etiqueta UI |
| ------------- | ----------- |
| `pending`     | Pendiente   |
| `in_progress` | En trámite  |
| `rejected`    | Rechazada   |
| `closed`      | Cerrada     |

```ts
// domain/IncidentStatus.ts
export type IncidentStatus = 'pending' | 'in_progress' | 'rejected' | 'closed'

// domain/Incident.ts — fila del listado
export type Incident = {
  id: string
  incidentNumber: string // INC-2026-0048
  clientName: string
  clientPhoneNumber: string // 968 080 770
  createdAt: string // ISO 8601
  status: IncidentStatus
}

// domain/IncidentDetail.ts — consumido por SPEC 03
export type IncidentDetail = {
  id: string
  incidentNumber: string
  deliveryNoteNumber: string
  createdAt: string // ISO 8601 (fecha y hora)
  status: IncidentStatus
  product: { name: string; reference: string; affectedUnits: number }
  incidentReason: string // código del catálogo (claims.reasons.*)
  description: string
  photos: IncidentPhoto[]
  client: {
    name: string
    companyName: string
    reference: string // CLI-00552
    email: string
    phoneNumber: string
  }
}

// domain/IncidentPhoto.ts
export type IncidentPhoto = {
  id: string
  url: string
  filename: string
  sizeBytes: number
}
```

Builders: `buildIncident`, `buildIncidentDetail` y `buildIncidentPhoto` transforman DTO → dominio. `IncidentStatusDto` e `IncidentStatus` comparten literales; el mapper no traduce.

```ts
// infra/dto/IncidentDto.ts
export type IncidentStatusDto = 'pending' | 'in_progress' | 'rejected' | 'closed'

export type IncidentDto = {
  id: string
  incidentNumber: string
  clientName: string
  clientPhoneNumber: string
  createdAt: string
  status: IncidentStatusDto
}

export type IncidentsDto = {
  pagination: { total: number; page: number; limit: number }
  items: IncidentDto[]
}

// infra/dto/IncidentDetailDto.ts — espejo de IncidentDetail
// (product, incidentReason, description, photos[{ id, url, filename, sizeBytes }], client)
```

```ts
// infra/queries/IncidentsQuery.ts
export type IncidentsQuery = {
  page?: number
  limit?: number
  client?: string
  phoneNumber?: string
  dateFrom?: string // YYYY-MM-DD
  dateTo?: string // YYYY-MM-DD
  status?: IncidentStatusDto
}

// infra/command/UpdateIncidentStatusCommand.ts
export type UpdateIncidentStatusCommand = { status: IncidentStatusDto }
```

### Contrato de los endpoints mock

| Endpoint                        | Método | Uso                 | Respuesta 200                   |
| ------------------------------- | ------ | ------------------- | ------------------------------- |
| `/claims/incidents`             | GET    | Listado con filtros | `{ pagination, items }`         |
| `/claims/incidents/{id}`        | GET    | Detalle             | `IncidentDetailDto`             |
| `/claims/incidents/{id}/status` | PUT    | Actualiza estado    | `IncidentDetailDto` actualizado |

- `GET /claims/incidents`: query `page` (def. 1), `limit` (def. 10), `client`, `phoneNumber`, `dateFrom`, `dateTo`, `status`. Orden `createdAt` descendente. Filtros: `client` contiene (case-insensitive, `.trim()`), `phoneNumber` contiene, `dateFrom`/`dateTo` rango inclusivo por día, `status` igualdad.
- `GET /claims/incidents/{id}`: 404 `INCIDENT_NOT_FOUND` si no existe.
- `PUT /claims/incidents/{id}/status`: body `{ "status": "in_progress" }`. 400 `INCIDENT_INVALID_STATUS`, 404 `INCIDENT_NOT_FOUND`. Devuelve el detalle actualizado.
- Errores con el contrato común de `docs/claims-endpoints.md` (`statusCode`, `timestamp`, `path`, `method`, `message`, `errorCode`).
- **Autenticación y autorización (endpoints privados):** los tres exigen sesión válida con `Authorization: Bearer <accessToken>`, que `app/plugins/api.ts` inyecta automáticamente en toda llamada de `$api`; ante un `401` intenta refrescar el token y, si falla, cierra sesión y redirige a `/login`.
- **Roles por endpoint:** `GET` listado y detalle → admin o comercial; `PUT` estado → solo admin. Errores de seguridad dentro del contrato común: `401 UNAUTHORIZED` sin token/sesión y `403 FORBIDDEN` con rol no permitido.
- Con mocks no hay HTTP ni token real: la protección del cliente son los middleware de sesión (`auth.global`) y rol (`role`) en las rutas y `canUpdateStatus` (SPEC 03); el `401`/`403` queda fijado en el contrato para backend.

### Semilla del mock

14 incidencias con fechas relativas a hoy (offset en días) para que siempre haya datos recientes, y variedad de estados, clientes y páginas. Hora fija por fila; orden por fecha descendente.

| id  | incidentNumber | Cliente                 | Días | Hora  | Estado      | Producto                         | Ref      | Uds | Motivo                  | Fotos |
| --- | -------------- | ----------------------- | ---- | ----- | ----------- | -------------------------------- | -------- | --- | ----------------------- | ----- |
| 1   | INC-2026-0048  | Sabor Andaluz           | 0    | 10:34 | pending     | Aceite de oliva virgen extra 1 L | AOVE-001 | 1   | damaged_or_defective    | 2     |
| 2   | INC-2026-0047  | Hostelería El Roble     | 1    | 09:15 | pending     | Jamón ibérico de cebo loncheado  | JB-100   | 2   | incorrect_quantity      | 0     |
| 3   | INC-2026-0046  | Distribuciones Marbella | 2    | 12:40 | in_progress | Queso manchego curado 3 kg       | QMC-300  | 1   | not_what_i_ordered      | 0     |
| 4   | INC-2026-0045  | Sabor Andaluz           | 3    | 16:05 | pending     | Anchoas del Cantábrico 00        | ANC-050  | 3   | product_has_not_arrived | 0     |
| 5   | INC-2026-0044  | Supermercados La Vega   | 5    | 11:20 | closed      | Aceite de oliva virgen extra 5 L | AOV-500  | 1   | damaged_or_defective    | 2     |
| 6   | INC-2026-0043  | Restaurante Puerto Azul | 7    | 18:45 | rejected    | Queso manchego curado 3 kg       | QMC-300  | 2   | incorrect_price         | 0     |
| 7   | INC-2026-0042  | Distribuciones Marbella | 9    | 08:55 | closed      | Jamón ibérico de cebo loncheado  | JB-100   | 1   | incorrect_quantity      | 0     |
| 8   | INC-2026-0041  | Hostelería El Roble     | 12   | 13:30 | in_progress | Aceite de oliva virgen extra 1 L | AOVE-001 | 4   | other_issue             | 1     |
| 9   | INC-2026-0040  | Supermercados La Vega   | 15   | 10:10 | pending     | Anchoas del Cantábrico 00        | ANC-050  | 6   | incorrect_quantity      | 0     |
| 10  | INC-2026-0039  | Sabor Andaluz           | 18   | 17:25 | rejected    | Aceite de oliva virgen extra 5 L | AOV-500  | 1   | product_has_not_arrived | 0     |
| 11  | INC-2026-0038  | Restaurante Puerto Azul | 21   | 09:40 | closed      | Aceite de oliva virgen extra 1 L | AOVE-001 | 2   | damaged_or_defective    | 2     |
| 12  | INC-2026-0037  | Distribuciones Marbella | 26   | 14:15 | in_progress | Queso manchego curado 3 kg       | QMC-300  | 1   | other_issue             | 1     |
| 13  | INC-2026-0036  | Hostelería El Roble     | 32   | 11:50 | rejected    | Jamón ibérico de cebo loncheado  | JB-100   | 3   | not_what_i_ordered      | 0     |
| 14  | INC-2026-0035  | Supermercados La Vega   | 40   | 16:35 | closed      | Anchoas del Cantábrico 00        | ANC-050  | 2   | incorrect_price         | 0     |

Clientes de la semilla (5):

| Cliente                 | Razón social                    | Referencia | Email                     | Teléfono    |
| ----------------------- | ------------------------------- | ---------- | ------------------------- | ----------- |
| Sabor Andaluz           | SABOR ANDALUZ, C.B.             | CLI-00552  | pedidos@example.com       | 968 080 770 |
| Hostelería El Roble     | HOSTELERÍA EL ROBLE, S.L.       | CLI-00417  | compras@elroble.example   | 952 210 334 |
| Distribuciones Marbella | DISTRIBUCIONES MARBELLA, S.L.U. | CLI-00398  | pedidos@dmarbella.example | 951 448 902 |
| Supermercados La Vega   | SUPERMERCADOS LA VEGA, S.A.     | CLI-00312  | central@lavega.example    | 958 667 201 |
| Restaurante Puerto Azul | PUERTO AZUL HOSTELERÍA, S.L.    | CLI-00471  | cocina@puertoazul.example | 950 334 118 |

Reglas de la semilla:

- Fotos: `/incidencia_1.jpg` (1.843.200 bytes → «1,8 MB») y `/incidencia_2.jpg` (1.228.800 bytes → «1,2 MB»), ya existentes en `public/`; nombres `producto-dañado.jpg` y `estado-embalaje.jpg`. Solo las filas indicadas llevan fotos, coherente con los motivos que las exigen en el flujo público.
- Albarán por incidencia con formato `2026-NNNNN` (p. ej. `2026-58321` para la fila 1).
- Descripciones de ejemplo en castellano (rotura, faltante, referencia errónea, no servido, precio). La fila 1 usa el texto del diseño, con dos párrafos.
- `PUT` muta la semilla en memoria: listado y detalle reflejan el cambio hasta recargar la página.

## Implementation plan

1. Extender i18n: clave `incidents` (page, table, filters, statuses, errors) en `claims.es.ts` y `sideBar.incidents` en `shared.es.ts`.
2. Crear dominio `IncidentStatus`, `Incident`, `IncidentDetail`, `IncidentPhoto` + builders y barrel.
3. Crear infra: DTOs, `IncidentsQuery`, `UpdateIncidentStatusCommand`, extender `claimsApiPaths.ts` y barrel.
4. Crear `incidentRepository.ts` (`getIncidents`, `getIncidentById`, `updateIncidentStatus`) con adaptador mock bajo `public.useClaimMocks`, y `infra/mock/incidentMock.ts` (semilla, filtros, paginación, detalle, PUT, retardos ~600 ms y errores). Verificación manual del mock con llamadas directas.
5. Crear `IncidentStatusBadge.vue` (colores `warning`/`info`/`error`/`success`, variante `subtle`) y `useIncidents.ts` (filtros con debounce de 300 ms, paginación, manejo de errores con `incidents.errors.*`).
6. Crear `IncidentsTable.vue` (fila de filtros, `UTable`, `UPagination`, chevron) y la página `(dashboard)/incidents.vue` con `definePageMeta` de roles; crear el placeholder `(dashboard)/incidents/[id].vue`. Verificación MCP: listado, filtros, paginación y navegación.
7. Añadir la opción 'Incidencias' al `DashboardSideBar` (icono `i-lucide-circle-alert`, visible con `isAdmin || isCommercial`, antes de 'Usuarios'). Verificación MCP del menú por rol.
8. Documentar los tres endpoints en `docs/claims-endpoints.md` (sección nueva con autenticación Bearer, roles por endpoint y respuestas 401/403, + ajuste de la sección de alcance).
9. Verificación completa con Playwright MCP (claro/oscuro, móvil, consola sin errores) y pulir con `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] 'Incidencias' aparece en el menú para admin y comercial y navega a `/incidents`; no aparece para coordinator ni read_only.
- [ ] Un usuario sin rol permitido que entra a `/incidents` es redirigido a `/`.
- [ ] El listado muestra una fila por incidencia con Cliente (avatar con iniciales + nombre), Teléfono (enlace `tel:`), Fecha de incidencia (`formatDate`) y Estado (tag).
- [ ] El tag usa la combinación de color y variante acordada para los 4 estados.
- [ ] Orden descendente por fecha y paginación de 10 con el total del mock.
- [ ] El filtro de cliente (debounce 300 ms) no distingue mayúsculas y al limpiarlo vuelve el listado completo.
- [ ] El filtro de teléfono busca por coincidencia parcial.
- [ ] El rango desde/hasta incluye ambos extremos por día y se combina con el resto de filtros.
- [ ] El filtro de estado ofrece 'Todos' y los 4 estados, y se combina con el resto.
- [ ] Cambiar cualquier filtro resetea a la página 1.
- [ ] Clic en la fila o en el chevron navega a `/incidents/{id}`.
- [ ] El mock aplica retardos y lanza `INCIDENT_NOT_FOUND` / `INCIDENT_INVALID_STATUS` en los casos definidos.
- [ ] `docs/claims-endpoints.md` documenta los tres endpoints con query, cuerpo, respuestas de error y ejemplos `curl`.
- [ ] Las rutas privadas quedan tras el middleware de sesión global: sin sesión, `/incidents` y `/incidents/[id]` redirigen a `/login`.
- [ ] El contrato documenta para los tres endpoints la autenticación Bearer, los roles por endpoint y las respuestas 401/403.
- [ ] Claro/oscuro y viewport móvil correctos, sin errores en consola (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** incidencia = producto reclamado. Una reclamación pública con N productos genera N incidencias independientes, cada una con su estado. El diseño del detalle (un producto) encaja sin adaptaciones.
- **Sí:** mocks con semilla independiente del flujo público. El flujo público no recoge datos de cliente; conectarlos obligaría a sintetizarlos.
- **Sí:** paths bajo el namespace del módulo (`/claims/incidents`) para separar el recurso «incidencia» del `POST /claims` público.
- **Sí:** `PUT` para el estado, no `PATCH` (petición explícita).
- **Sí:** códigos de estado estables en inglés + etiquetas i18n en español, como el resto de DTOs del proyecto.
- **Sí:** nomenclatura 'Incidencias' en toda la sección (menú, títulos, rutas `/incidents`), siguiendo los diseños.
- **Sí:** endpoints privados con token: los tres exigen sesión (Bearer inyectado por `$api`); lectura para admin y comercial y `PUT` solo admin, con `401`/`403` en el contrato. Con mocks la seguridad es de UI; el backend implementará el `401`/`403` real.
- **Sí:** lista basada en la vista de usuarios: `UDashboardPanel` + `DashboardSubMenu`, filtros + `UTable` + `UPagination`, fila clicable + chevron.
- **Sí:** filtro de fechas por rango inclusivo desde/hasta.
- **Sí:** colores `warning` / `info` / `error` / `success` con variante `subtle`.
- **Sí:** ampliar `docs/claims-endpoints.md` en lugar de crear un documento nuevo.
- **No:** badge de pendientes en el menú ni KPIs de cabecera. Requiere contadores extra y no estaba en la petición.
- **No:** conexión del mock con el flujo público.
- **No:** suite Playwright Test; la verificación MCP es interactiva.

## Risks

| Risk                                                            | Mitigation                                                                                                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| El contrato mock se desvíe del backend futuro                   | Contrato documentado en `docs/claims-endpoints.md`, aislado en DTOs y repositorio; la UI no cambia                                            |
| Semántica de fechas sensible a zona horaria                     | Comparación por día con fechas `YYYY-MM-DD`; semántica documentada en el mock                                                                 |
| Con mocks no hay token ni 401/403 reales: la seguridad es de UI | Contrato documentado (Bearer + roles + 401/403); al integrar backend, `$api` ya envía el token y gestiona el refresh/cierre de sesión con 401 |
| La semilla en memoria se pierde al recargar                     | Aceptado y documentado: es un mock                                                                                                            |

## What is **not** in this spec

- Vista detalle y modal de fotos (SPEC 03).
- Badge de pendientes, KPIs y exportaciones.
- Backend real, notificaciones e historial de estados.
- Conexión del mock con el flujo público.
- Suite de tests E2E en el repo.
