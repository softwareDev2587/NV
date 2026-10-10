# SPEC 04 — Listado de incidencias con datos de cliente y docs separadas

> **Status:** aprobado
> **Depends on:** SPEC 02, SPEC 03
> **Date:** 2026-10-10
> **Objective:** Mostrar los datos de cliente (ID, nombre comercial, razón social y CIF) en el listado y en el detalle de incidencias, simplificar los filtros a cliente y estado, sustituir la columna de acciones por el clic en fila y separar el contrato de endpoints en dos documentos (público y privado).

## Why this spec exists

El listado de incidencias (SPEC 02) muestra solo el nombre y el teléfono del cliente, y sus filtros incluyen teléfono y rango de fechas. El equipo necesita identificar al cliente por sus datos comerciales y fiscales (ID de cliente, nombre comercial, razón social y CIF) y localizarlo con una búsqueda única. Además, `docs/claims-endpoints.md` documenta juntos el flujo público y el panel privado, y el backend pide separarlos para trabajar cada contrato con su equipo. El detalle (SPEC 03) debe mostrar también el ID de cliente y el CIF.

## Scope

**In:**

- Contrato nuevo de `GET /claims/incidents`: cliente anidado (`idClient`, `name`, `businessName`, `cif`, `phone`), query `client` + `status`, sin `phoneNumber`, `dateFrom` ni `dateTo`.
- Cliente del detalle (`GET /claims/incidents/{id}`): añade `idClient` y `cif`, alinea `businessName` y `phone` con la API de clientes y elimina `reference`.
- Mock `incidentMock.ts`: semilla de clientes con `idClient` y CIF, filtro único de cliente multi-campo y retirada de los filtros de teléfono y fechas.
- Listado `/incidents`: 8 columnas (N.º de incidencia, ID Cliente, Nombre comercial, Razón social, CIF, Teléfono, Fecha de incidencia y Estado), sin columna de acciones y con navegación por clic en fila; filtros reducidos a cliente y estado.
- Detalle `/incidents/[id]`: card «Detalles del cliente» con ID Cliente y CIF; sin «Referencia del cliente».
- i18n de tabla, filtros y card de cliente.
- Documentación dividida: `docs/claims-endpoints.md` (solo flujo público) y `docs/claims-incidents-endpoints.md` (solo panel privado, autocontenido), enlazados entre sí.
- Verificación de interfaz con el MCP de Playwright (interactiva, sin ficheros de test).

**Out of scope (for future specs):**

- Cambios del flujo público y de sus endpoints (`verify`, `claim-reasons`, `POST /claims`).
- Filtros por columna (CIF propio, razón social) y rango de fechas.
- Edición de datos del cliente, KPIs, badge de pendientes y exportaciones.
- Backend real, persistencia, notificaciones e historial de estados.
- Suite de tests E2E en el repo.

## Data model

### Contrato `GET /claims/incidents` (listado)

```ts
// infra/queries/IncidentsQuery.ts
type IncidentsQuery = {
  page?: number
  limit?: number
  client?: string // búsqueda única: idClient, nombre comercial, razón social o CIF
  status?: IncidentStatusDto
}

// infra/dto/IncidentDto.ts
type IncidentStatusDto = 'pending' | 'in_progress' | 'rejected' | 'closed'

type IncidentClientDto = {
  idClient: number
  name: string // nombre comercial
  businessName: string // razón social
  cif: string
  phone: string | null
}

type IncidentDto = {
  id: string
  incidentNumber: string
  createdAt: string // ISO 8601
  status: IncidentStatusDto
  client: IncidentClientDto
}

type IncidentsDto = {
  pagination: { total: number; page: number; limit: number }
  items: IncidentDto[]
}
```

Semántica de `client`: coincide (AND con el resto) si `String(idClient)`, `name`, `businessName` o `cif` contienen el término, case-insensitive y con `.trim()`. Se mantienen orden `createdAt` descendente, paginación `page`/`limit` y `total` filtrado.

### Contrato `GET /claims/incidents/{id}` (detalle) — solo cambia el cliente

```ts
type IncidentDetailDto = {
  id: string
  incidentNumber: string
  deliveryNoteNumber: string
  createdAt: string
  status: IncidentStatusDto
  product: { name: string; reference: string; affectedUnits: number }
  incidentReason: string
  description: string
  photos: IncidentPhotoDto[]
  client: {
    idClient: number
    name: string
    businessName: string
    cif: string
    email: string
    phone: string | null
  }
}
```

Cambios: `companyName` → `businessName`, `phoneNumber` → `phone` (alineado con la API de clientes), se añaden `idClient` y `cif`, y desaparece `reference`.

### Dominio e interfaces

- `domain/Incident.ts`: `Incident` pasa a llevar `client: IncidentClientDto` (misma forma que el DTO); `buildIncident` mapea el objeto anidado.
- `domain/IncidentDetail.ts`: `client` con `idClient`, `name`, `businessName`, `cif`, `email`, `phone`; `buildIncidentDetail` ajusta los renombrados.
- El resto de tipos (estados, producto, fotos, `UpdateIncidentStatusCommand`) no cambia.

### Semilla del mock (clientes)

Valores de ejemplo; el backend real devolverá los suyos. `idClient` reutiliza el número de las referencias actuales (`CLI-00552` → `552`).

| Cliente                 | idClient | Nombre comercial        | Razón social                    | CIF        | Email                     | Teléfono    |
| ----------------------- | -------- | ----------------------- | ------------------------------- | ---------- | ------------------------- | ----------- |
| Sabor Andaluz           | 552      | Sabor Andaluz           | SABOR ANDALUZ, C.B.             | E-30012345 | pedidos@example.com       | 968 080 770 |
| Hostelería El Roble     | 417      | Hostelería El Roble     | HOSTELERÍA EL ROBLE, S.L.       | B-29456789 | compras@elroble.example   | 952 210 334 |
| Distribuciones Marbella | 398      | Distribuciones Marbella | DISTRIBUCIONES MARBELLA, S.L.U. | B-29873456 | pedidos@dmarbella.example | 951 448 902 |
| Supermercados La Vega   | 312      | Supermercados La Vega   | SUPERMERCADOS LA VEGA, S.A.     | A-18056789 | central@lavega.example    | 958 667 201 |
| Restaurante Puerto Azul | 471      | Restaurante Puerto Azul | PUERTO AZUL HOSTELERÍA, S.L.    | B-04012345 | cocina@puertoazul.example | 950 334 118 |

El resto de la semilla (14 incidencias, fechas relativas, estados, detalle, mutación del PUT y errores `INCIDENT_NOT_FOUND` / `INCIDENT_INVALID_STATUS`) no cambia.

## Implementation plan

1. Actualizar i18n `claims.es.ts`: tabla (añadir `incidentNumber`, `idClient`, `name`, `businessName`, `cif`; sustituir `client` y `phoneNumber`; eliminar `open`), filtros (eliminar `phonePlaceholder`, `dateFrom` y `dateTo`; placeholder de cliente acorde a la búsqueda multi-campo) y card de cliente del detalle (sustituir `reference` por `idClient`, añadir `cif`, `name` y `businessName` como etiquetas).
2. Actualizar dominio: `Incident.ts` (cliente anidado) e `IncidentDetail.ts` (renombrados, sin `reference`, con `idClient` y `cif`) y sus builders.
3. Actualizar infra: `IncidentDto.ts`, `IncidentDetailDto.ts` e `IncidentsQuery.ts` según el contrato de arriba.
4. Actualizar `incidentMock.ts`: `MockClient` con `idClient` y `cif` (renombres incluidos), `toIncidentDto` con cliente anidado, filtro único de cliente (multi-campo) + estado, y eliminación de las ramas de teléfono y fechas (y de `toLocalDay` si queda sin uso). Verificación manual del mock con llamadas directas.
5. Actualizar el listado UI: `IncidentsTable.vue` (8 columnas en el orden acordado, celda de teléfono con enlace `tel:` o `-` si es null, eliminación de la columna chevron manteniendo el clic en fila, filtros solo cliente + estado) y `useIncidents.ts` (quitar `phoneNumber`, `dateFrom`, `dateTo`; watcher `[client, statusFilter]`; query nueva). Limpiar los bindings correspondientes en `app/pages/(dashboard)/incidents/index.vue`. Verificación MCP intermedia del listado.
6. Actualizar la card de cliente del detalle: `IncidentDetailClientCard.vue` con ID Cliente y CIF, etiquetas de nombre comercial y razón social, sin referencia y con teléfono null-safe. Verificación MCP del detalle.
7. Separar la documentación:
   - `docs/claims-endpoints.md` → solo flujo público: contexto, contrato común de errores con los códigos públicos, `verify`, `POST /claims`, `claim-reasons`, validaciones públicas, tipos públicos, peticiones/recomendaciones y fuera de alcance; con enlace al documento privado y sin rastro de la sección 6 actual.
   - `docs/claims-incidents-endpoints.md` (nuevo) → solo panel privado y autocontenido: contexto, contrato común de errores duplicado + códigos privados, autenticación y roles, estados, los tres endpoints con los contratos nuevos (listado con cliente anidado y query `client`/`status`; detalle sin `reference`), semilla del mock con `idClient`/CIF, tipos TypeScript privados, peticiones para backend y fuera de alcance; con enlace al documento público.
8. Verificación MCP completa: listado (columnas, búsqueda por ID/nombre/razón social/CIF, estado, combinación, reset de página, clic en fila), detalle (ID Cliente y CIF, sin referencia, email y teléfono), claro/oscuro, móvil y consola sin errores.
9. Pulir: `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] La tabla muestra 8 columnas en este orden: N.º de incidencia, ID Cliente, Nombre comercial, Razón social, CIF, Teléfono, Fecha de incidencia y Estado.
- [ ] No existe columna de acciones ni chevron; clic en cualquier fila navega a `/incidents/{id}`.
- [ ] Han desaparecido los filtros de teléfono y de rango de fechas; quedan búsqueda de cliente y estado.
- [ ] Buscar por nombre comercial, razón social, CIF o ID Cliente filtra por coincidencia parcial sin distinguir mayúsculas; al limpiar vuelve el listado completo.
- [ ] Cliente y estado se combinan con AND y cambiar cualquier filtro resetea a la página 1.
- [ ] Cada fila muestra el `idClient`, nombre comercial, razón social, CIF y teléfono (enlace `tel:` o `-` si es null) del mock.
- [ ] El mock mantiene paginación, orden descendente y errores `INCIDENT_NOT_FOUND` / `INCIDENT_INVALID_STATUS`.
- [ ] El detalle muestra ID Cliente y CIF, mantiene nombre comercial, razón social, email y teléfono, y ya no muestra «Referencia del cliente».
- [ ] `docs/claims-endpoints.md` documenta solo los 3 endpoints públicos y `docs/claims-incidents-endpoints.md` solo los 3 privados (auth, roles y errores propios); ambos se enlazan entre sí.
- [ ] El contrato documentado del listado incluye cliente anidado (`idClient`, `name`, `businessName`, `cif`, `phone`) y query `client`/`status`; el del detalle, `idClient`, `cif`, `businessName` y `phone`, sin `reference`.
- [ ] No quedan claves i18n muertas de la tabla y filtros anteriores (`table.client`, `table.open`, `filters.phonePlaceholder`, `filters.dateFrom`, `filters.dateTo`, `detail.client.reference`).
- [ ] Claro/oscuro y viewport móvil correctos, sin errores en consola (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** ID Cliente es `idClient` (numérico), el mismo campo que llega en la tabla de Clientes; no la referencia `CLI-00552`.
- **Sí:** la tabla mantiene también N.º de incidencia y Teléfono: 8 columnas en total, con el orden acordado.
- **Sí:** filtros reducidos a búsqueda de cliente y estado; se eliminan teléfono y rango de fechas (y sus parámetros del contrato).
- **Sí:** el parámetro de búsqueda se mantiene como `client`, con semántica ampliada a idClient, nombre comercial, razón social y CIF.
- **Sí:** cliente anidado en el DTO del listado, con la misma forma que el del detalle.
- **Sí:** nombres alineados con la API de clientes (`businessName`, `phone`); obliga a renombrar también el contrato del detalle (SPEC 03), asumido porque el backend real aún no está integrado.
- **Sí:** `client.reference` se elimina del contrato del detalle al no pintarse ya.
- **Sí:** en el detalle se mantiene el bloque de identidad (avatar, nombre comercial y razón social) con sus etiquetas, se añaden filas de ID Cliente y CIF y se retira la referencia.
- **Sí:** documentación autocontenida en cada documento, enlazados entre sí; el público conserva el nombre `claims-endpoints.md`.
- **Sí:** no se tocan las specs 02 y 03 (documentos aprobados con valor histórico); esta spec registra la separación de docs.
- **Sí:** no se toca `specs/.spec-config.yml` (ya existe; `AutoCreateBranch: true`).
- **No:** filtro de CIF independiente ni rango de fechas.
- **No:** cambios en el flujo público ni en sus endpoints (solo se limpia su documentación).
- **No:** suite Playwright Test; la verificación MCP es interactiva.

## Risks

| Risk                                                                                                             | Mitigation                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| El renombrado de campos del detalle (`companyName`, `phoneNumber`) choca con una implementación backend en curso | El backend real aún no está integrado (mocks activos); el contrato nuevo queda fijado en `docs/claims-incidents-endpoints.md` |
| Los `idClient` y CIF del mock no coinciden con datos reales                                                      | Son valores de ejemplo documentados; al integrar backend se usan los reales y el contrato fija tipos y origen                 |
| La búsqueda única pierde precisión frente a filtros por columna                                                  | Decisión tomada; coincidencia parcial case-insensitive sobre los 4 campos del cliente                                         |
| El teléfono pasa a ser nullable en el contrato                                                                   | El mock siempre trae teléfono; la celda y la card manejan `null` con «-» de forma defensiva                                   |
| Las specs 02/03 quedan con referencias al doc antiguo                                                            | Decisión tomada (histórico); los documentos nuevos se enlazan entre sí y serán la referencia viva                             |

## What is **not** in this spec

- Cambios del flujo público de reclamaciones.
- Filtros por columna, rango de fechas o CIF.
- Edición de datos del cliente, KPIs, badge de pendientes y exportaciones.
- Backend real, persistencia, notificaciones e historial de estados.
- Suite de tests E2E en el repo.
