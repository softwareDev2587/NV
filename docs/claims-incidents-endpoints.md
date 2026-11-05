# Contrato de endpoints — Panel privado de incidencias (claims/incidents)

Documento de referencia para el equipo de backend. Describe los **tres endpoints privados** que consume el panel de incidencias del frontend: el listado (`GET /claims/incidents`), el detalle (`GET /claims/incidents/{id}`) y el cambio de estado (`PUT /claims/incidents/{id}/status`). Es autocontenido: incluye autenticación y roles, estados, contrato común de errores, semilla del mock y tipos TypeScript.

> ¿Primera lectura? El contexto de negocio, los flujos completos (público y privado) y el ciclo de vida de las incidencias están en [`docs/claims-flujo-funcional.md`](./claims-flujo-funcional.md): este contrato define el **cómo**; el documento funcional, el **qué** y el **por qué**.

> El flujo público de reclamaciones (`GET /claims/delivery-notes/verify`, `GET /claims/claim-reasons` y `POST /claims`) se documenta aparte, en [`docs/claims-endpoints.md`](./claims-endpoints.md).

> Estado actual: el frontend está implementado con mocks (`public.useClaimMocks = true`). Al activar el backend real solo se cambia el adaptador del repositorio (`app/modules/claims/infra/incidentRepository.ts`); la UI no cambia.

---

## 1. Contexto general

Una **incidencia** es un producto reclamado: una reclamación pública con N productos genera N incidencias independientes, cada una con su propio estado. El listado vive en `/incidents` y el detalle en `/incidents/[id]`.

| Aspecto          | Valor                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Rutas privadas   | `/incidents` (listado) y `/incidents/[id]` (detalle); requieren sesión y rol admin/comercial                                   |
| Módulo frontend  | `app/modules/claims/`                                                                                                          |
| Base URL         | `NUXT_PUBLIC_API_BASE` (ej. `https://api.dominio.com/api`)                                                                     |
| Autenticación    | **Requerida**: `Authorization: Bearer <accessToken>` en los tres endpoints (ver sección 3)                                     |
| Formato de datos | JSON `camelCase` en todas las respuestas                                                                                       |
| Cliente HTTP     | `ofetch` (`$api`). Cualquier respuesta no `2xx` lanza excepción y se lee `error.data` con el contrato de error de la sección 2 |
| Charset          | `UTF-8` (los nombres y descripciones pueden contener acentos)                                                                  |
| CORS             | Sí. Permitir métodos `GET, PUT`, cabeceras `Content-Type, Authorization, Accept` y el origen del frontend                      |

---

## 2. Contrato común de errores

Todas las respuestas de error deben seguir este formato (definido en `app/modules/shared/infra/Error.ts`):

```ts
type ErrorResponse = {
  statusCode: number // Código HTTP
  timestamp: string // ISO 8601 UTC, ej. "2026-10-05T10:15:30.123Z"
  path: string // Ruta solicitada, ej. "/claims/incidents/1"
  method: string // "GET" | "PUT"
  message: string // Mensaje legible para logs
  errorCode: string // Clave estable que el frontend usa para i18n
}
```

Ejemplo:

```json
{
  "statusCode": 404,
  "timestamp": "2026-10-05T10:15:30.123Z",
  "path": "/claims/incidents/1",
  "method": "GET",
  "message": "Incident not found",
  "errorCode": "INCIDENT_NOT_FOUND"
}
```

### Códigos de error que la UI maneja hoy

| `errorCode`               | HTTP sugerido | Momento                                              | Comportamiento en la UI                                                                                |
| ------------------------- | ------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `INCIDENT_NOT_FOUND`      | `404`         | Incidencia inexistente (detalle y PUT)               | Toast «No encontramos esa incidencia»; en el detalle vuelve al listado                                 |
| `INCIDENT_INVALID_STATUS` | `400`         | PUT con estado ausente o fuera de los cuatro válidos | Toast «El estado indicado no es válido»; el estado mostrado no cambia                                  |
| `UNAUTHORIZED`            | `401`         | Sin token o sesión inválida/expirada                 | El plugin intenta refrescar el token; si falla, cierra la sesión y redirige a `/login`                 |
| `FORBIDDEN`               | `403`         | Sesión válida, pero el rol no permite la operación   | El backend rechaza; la UI lo pinta como error de negocio                                               |
| _(cualquier otro)_        | `4xx`/`5xx`   | Errores no contemplados                              | Toast mostrando el propio `errorCode` como texto (si no existe traducción, se pinta la clave tal cual) |

Recomendaciones:

- **Siempre** incluir `errorCode` en errores de negocio; sin él, la UI muestra un código vacío.
- Añadir traducciones nuevas es barato en frontend (`app/modules/claims/ui/claims.es.ts`), así que se pueden acordar códigos más específicos.

---

## 3. Autenticación y roles

- Los tres endpoints son **privados**: exigen sesión válida con `Authorization: Bearer <accessToken>`.
- `app/plugins/api.ts` inyecta el token automáticamente en toda llamada de `$api`. Ante un `401`, intenta refrescar el token; si el refresco falla, cierra la sesión y redirige a `/login`.
- Roles por endpoint:

| Endpoint                        | Método | Roles permitidos      |
| ------------------------------- | ------ | --------------------- |
| `/claims/incidents`             | GET    | `admin`, `commercial` |
| `/claims/incidents/{id}`        | GET    | `admin`, `commercial` |
| `/claims/incidents/{id}/status` | PUT    | `admin`               |

- Errores de seguridad (contrato común de la sección 2):

| HTTP  | `errorCode`    | Causa                                              |
| ----- | -------------- | -------------------------------------------------- |
| `401` | `UNAUTHORIZED` | Sin token o sesión inválida/expirada               |
| `403` | `FORBIDDEN`    | Sesión válida, pero el rol no permite la operación |

- Con mocks (`public.useClaimMocks = true`) no hay HTTP ni token real: la protección del cliente son los middleware de sesión (`auth.global`) y rol (`role`) en las rutas, y en el detalle el cambio de estado solo se ofrece al admin. El `401`/`403` real queda fijado en este contrato para el backend.

---

## 4. Estados de la incidencia

| Código        | Etiqueta UI | Significado               |
| ------------- | ----------- | ------------------------- |
| `pending`     | Pendiente   | Estado inicial            |
| `in_progress` | En trámite  | En revisión por el equipo |
| `rejected`    | Rechazada   | Incidencia desestimada    |
| `closed`      | Cerrada     | Resuelta y cerrada        |

Los códigos son estables (inglés, snake_case); la etiqueta visible se resuelve en cliente con i18n (`claims.incidents.statuses.*`).

---

## 5. `GET /claims/incidents`

Listado paginado con búsqueda única de cliente y filtro por estado.

- **Path:** `/claims/incidents`
- **Método:** `GET`
- **Autenticación:** Bearer (admin o comercial)
- **Fuente frontend:** `incidentRepository.getIncidents` · Query: `app/modules/claims/infra/queries/IncidentsQuery.ts`

### Query params

| Parámetro | Tipo                                                 | Obligatorio  | Descripción                                                                                                         |
| --------- | ---------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------- |
| `page`    | `number`                                             | No (def. 1)  | Página solicitada (1-based)                                                                                         |
| `limit`   | `number`                                             | No (def. 10) | Tamaño de página                                                                                                    |
| `client`  | `string`                                             | No           | Búsqueda única «contiene» sobre `String(idClient)`, `name`, `businessName` y `cif`, case-insensitive, con `.trim()` |
| `status`  | `pending` \| `in_progress` \| `rejected` \| `closed` | No           | Igualdad exacta de estado                                                                                           |

Semántica:

- `client` coincide si el término está contenido en `String(idClient)`, `name` (nombre comercial), `businessName` (razón social) o `cif`. La comparación es case-insensitive y se aplica `.trim()` al término.
- Los filtros son combinables entre sí (AND) y cambiar cualquiera resetea a `page = 1` en el frontend.
- Orden de resultados: `createdAt` **descendente**.
- `pagination.total` cuenta las filas que cumplen los filtros, no la página. Si `page` queda fuera de rango, devolver `items: []` manteniendo la paginación solicitada.

### Respuesta `200 OK`

```ts
type IncidentsDto = {
  pagination: { total: number; page: number; limit: number } // total = filas filtradas
  items: Array<{
    id: string
    incidentNumber: string // INC-2026-0048
    createdAt: string // ISO 8601
    status: 'pending' | 'in_progress' | 'rejected' | 'closed'
    client: {
      idClient: number // ID numérico del cliente (el mismo que en la tabla de clientes)
      name: string // nombre comercial
      businessName: string // razón social
      cif: string // CIF
      phone: string | null // teléfono; puede ser null
    }
  }>
}
```

Ejemplo:

```json
{
  "pagination": { "total": 14, "page": 1, "limit": 10 },
  "items": [
    {
      "id": "1",
      "incidentNumber": "INC-2026-0048",
      "createdAt": "2026-10-10T08:34:00.000Z",
      "status": "pending",
      "client": {
        "idClient": 552,
        "name": "Sabor Andaluz",
        "businessName": "SABOR ANDALUZ, C.B.",
        "cif": "E-30012345",
        "phone": "968 080 770"
      }
    }
  ]
}
```

Notas:

- `items` puede ser `[]`.
- `phone` es nullable; la UI pinta `-` cuando llega `null`.
- Los campos `businessName` y `phone` están alineados con la API de clientes.

### Errores esperados

| HTTP  | `errorCode`    | Causa                       |
| ----- | -------------- | --------------------------- |
| `401` | `UNAUTHORIZED` | Sin token o sesión inválida |
| `403` | `FORBIDDEN`    | Rol sin permiso             |

### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/incidents?page=1&limit=10&client=sabor&status=pending" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

---

## 6. `GET /claims/incidents/{id}`

Detalle de una incidencia (consumido por la vista `/incidents/[id]`).

- **Path:** `/claims/incidents/{id}`
- **Método:** `GET`
- **Autenticación:** Bearer (admin o comercial)
- **Fuente frontend:** `incidentRepository.getIncidentById` · DTO: `app/modules/claims/infra/dto/IncidentDetailDto.ts`

### Path params

| Parámetro | Tipo     | Obligatorio | Descripción                                         |
| --------- | -------- | ----------- | --------------------------------------------------- |
| `id`      | `string` | Sí          | `id` de la incidencia, tal cual llegó en el listado |

### Respuesta `200 OK`

```ts
type IncidentDetailDto = {
  id: string
  incidentNumber: string // INC-2026-0048
  deliveryNoteNumber: string // 2026-58321
  createdAt: string // ISO 8601 (fecha y hora)
  status: 'pending' | 'in_progress' | 'rejected' | 'closed'
  product: { name: string; reference: string; affectedUnits: number }
  incidentReason: string // código del catálogo claims.reasons.*
  description: string
  photos: Array<{ id: string; url: string; filename: string; sizeBytes: number }>
  client: {
    idClient: number // ID numérico del cliente
    name: string // nombre comercial
    businessName: string // razón social
    cif: string // CIF
    email: string
    phone: string | null // teléfono; puede ser null
  }
}
```

Ejemplo:

```json
{
  "id": "1",
  "incidentNumber": "INC-2026-0048",
  "deliveryNoteNumber": "2026-58321",
  "createdAt": "2026-10-10T08:34:00.000Z",
  "status": "pending",
  "product": {
    "name": "Aceite de oliva virgen extra 1 L",
    "reference": "AOVE-001",
    "affectedUnits": 1
  },
  "incidentReason": "damaged_or_defective",
  "description": "Al recibir el pedido, hemos detectado que una de las botellas de aceite de oliva estaba rota...",
  "photos": [
    {
      "id": "1",
      "url": "/incidencia_1.jpg",
      "filename": "producto-dañado.jpg",
      "sizeBytes": 1843200
    },
    {
      "id": "2",
      "url": "/incidencia_2.jpg",
      "filename": "estado-embalaje.jpg",
      "sizeBytes": 1228800
    }
  ],
  "client": {
    "idClient": 552,
    "name": "Sabor Andaluz",
    "businessName": "SABOR ANDALUZ, C.B.",
    "cif": "E-30012345",
    "email": "pedidos@example.com",
    "phone": "968 080 770"
  }
}
```

Notas:

- `photos` puede ser `[]`; `filename` es el nombre original del fichero y `sizeBytes` el tamaño en bytes (la UI lo formatea en `es-ES`).
- `url` debe ser una URL servible por el navegador (en el mock, rutas de `public/`).
- `client` no incluye referencia comercial: la UI ya no muestra «Referencia del cliente»; se identifica al cliente con `idClient`, nombre comercial, razón social y CIF.

### Errores esperados

| HTTP  | `errorCode`          | Causa                                 |
| ----- | -------------------- | ------------------------------------- |
| `401` | `UNAUTHORIZED`       | Sin token o sesión inválida           |
| `403` | `FORBIDDEN`          | Rol sin permiso                       |
| `404` | `INCIDENT_NOT_FOUND` | No existe una incidencia con ese `id` |

### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/incidents/1" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

---

## 7. `PUT /claims/incidents/{id}/status`

Actualiza el estado de una incidencia. Solo admin.

- **Path:** `/claims/incidents/{id}/status`
- **Método:** `PUT` (petición explícita; no `PATCH`)
- **Autenticación:** Bearer (solo admin)
- **Content-Type:** `application/json`
- **Fuente frontend:** `incidentRepository.updateIncidentStatus` · Command: `app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts`

### Body

```ts
type UpdateIncidentStatusCommand = {
  status: 'pending' | 'in_progress' | 'rejected' | 'closed'
}
```

Ejemplo:

```json
{ "status": "in_progress" }
```

Notas:

- Se aceptan las cuatro transiciones (cualquier estado → cualquier estado), sin historial.
- La operación es idempotente: fijar el estado actual responde `200` con el detalle sin cambios.

### Respuesta `200 OK`

Devuelve el **detalle completo actualizado** (`IncidentDetailDto`, misma forma que la sección 6). La UI refresca con él el tag del detalle; al volver al listado, la fila refleja el nuevo estado.

### Errores esperados

| HTTP  | `errorCode`               | Causa                                                  |
| ----- | ------------------------- | ------------------------------------------------------ |
| `400` | `INCIDENT_INVALID_STATUS` | `status` ausente o fuera de los cuatro códigos válidos |
| `401` | `UNAUTHORIZED`            | Sin token o sesión inválida                            |
| `403` | `FORBIDDEN`               | Rol distinto de admin                                  |
| `404` | `INCIDENT_NOT_FOUND`      | No existe una incidencia con ese `id`                  |

### Ejemplo `curl`

```bash
curl -X PUT "${API_BASE}/claims/incidents/1/status" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "status": "in_progress" }'
```

---

## 8. Semilla del mock

Con `public.useClaimMocks = true`, el panel se alimenta de `app/modules/claims/infra/mock/incidentMock.ts`. Los valores son de ejemplo; el backend real devolverá los suyos. `idClient` reutiliza el número de las referencias actuales (`CLI-00552` → `552`).

| Cliente                 | `idClient` | Nombre comercial (`name`) | Razón social (`businessName`)   | CIF (`cif`) | Email (`email`)           | Teléfono (`phone`) |
| ----------------------- | ---------- | ------------------------- | ------------------------------- | ----------- | ------------------------- | ------------------ |
| Sabor Andaluz           | 552        | Sabor Andaluz             | SABOR ANDALUZ, C.B.             | E-30012345  | pedidos@example.com       | 968 080 770        |
| Hostelería El Roble     | 417        | Hostelería El Roble       | HOSTELERÍA EL ROBLE, S.L.       | B-29456789  | compras@elroble.example   | 952 210 334        |
| Distribuciones Marbella | 398        | Distribuciones Marbella   | DISTRIBUCIONES MARBELLA, S.L.U. | B-29873456  | pedidos@dmarbella.example | 951 448 902        |
| Supermercados La Vega   | 312        | Supermercados La Vega     | SUPERMERCADOS LA VEGA, S.A.     | A-18056789  | central@lavega.example    | 958 667 201        |
| Restaurante Puerto Azul | 471        | Restaurante Puerto Azul   | PUERTO AZUL HOSTELERÍA, S.L.    | B-04012345  | cocina@puertoazul.example | 950 334 118        |

Notas:

- 14 incidencias con fechas relativas a hoy y variedad de estados (pendiente, en trámite, rechazada y cerrada).
- El `PUT` muta la semilla en memoria: listado y detalle reflejan el cambio hasta recargar la página.
- Errores reproducibles en local: `GET /claims/incidents/999` → `INCIDENT_NOT_FOUND`; `PUT` con un `status` no válido → `INCIDENT_INVALID_STATUS`.

---

## 9. Tipos TypeScript privados

Extraídos del código actual para que el backend vea el contrato exacto.

```ts
// app/modules/claims/infra/queries/IncidentsQuery.ts
type IncidentsQuery = {
  page?: number
  limit?: number
  client?: string // búsqueda única: idClient, nombre comercial, razón social o CIF
  status?: IncidentStatusDto
}

// app/modules/claims/infra/dto/IncidentDto.ts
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
  createdAt: string
  status: IncidentStatusDto
  client: IncidentClientDto
}

type IncidentsDto = {
  pagination: { total: number; page: number; limit: number }
  items: IncidentDto[]
}

// app/modules/claims/infra/dto/IncidentDetailDto.ts
type IncidentPhotoDto = {
  id: string
  url: string
  filename: string
  sizeBytes: number
}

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

// app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts
type UpdateIncidentStatusCommand = {
  status: IncidentStatusDto
}
```

Ficheros fuente implicados:

- `app/modules/claims/infra/claimsApiPaths.ts` — rutas `/claims/incidents[...]`
- `app/modules/claims/infra/incidentRepository.ts` — llamadas HTTP del panel privado (listado, detalle y estado) y mapeo DTO → dominio
- `app/modules/claims/infra/mock/incidentMock.ts` — mock del panel: semilla de clientes con `idClient`/CIF, filtros, paginación, detalle y mutación de estado en memoria
- `app/modules/claims/infra/dto/` — DTOs del panel (`IncidentDto.ts`, `IncidentDetailDto.ts`)
- `app/modules/claims/infra/queries/IncidentsQuery.ts` — parámetros del listado
- `app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts` — body del PUT
- `app/modules/claims/ui/composables/useIncidents.ts` — listado privado: filtros con debounce, paginación y manejo de errores
- `app/modules/claims/ui/composables/useIncidentDetail.ts` — detalle: carga y cambio de estado
- `app/modules/shared/infra/Error.ts` — contrato de error
- `specs/02-incidencias-endpoints-y-listado.md` — spec funcional del panel de incidencias
- `specs/03-detalle-incidencia.md` — spec funcional del detalle
- `specs/04-listado-incidencias-datos-cliente.md` — spec funcional de los datos de cliente y la separación de documentos

---

## 10. Peticiones y recomendaciones para backend

1. **Exigir `Authorization: Bearer`** en los tres endpoints y devolver `401`/`403` con el contrato común de la sección 2.
2. **Aplicar los roles por endpoint**: lectura para `admin`/`commercial`; el `PUT` de estado solo para `admin`.
3. **Replicar la semántica del listado**: `client` busca por coincidencia parcial case-insensitive (con `.trim()`) sobre `String(idClient)`, `name`, `businessName` y `cif`; `status` por igualdad exacta; ambos combinables con AND.
4. **Orden y paginación**: `createdAt` descendente y paginación por `page`/`limit` con `total` filtrado (no el de la página).
5. **`idClient` numérico**: es el mismo identificador que usa la tabla de clientes; no la referencia comercial antigua.
6. **Persistir el estado de la incidencia** de forma real (el mock solo lo muta en memoria hasta recargar).
7. **Devolver en el `PUT` el detalle completo actualizado**, no solo el estado.
8. **Devolver siempre JSON** (también en errores) con el contrato de la sección 2 y `Content-Type: application/json`.
9. **Timestamps** en ISO 8601 con zona UTC tanto en respuestas como en errores.
10. **Alinear nombres con la API de clientes** (`businessName`, `phone`); el detalle no devuelve referencia comercial.

---

## 11. Fuera de alcance de este contrato

- Notificaciones/emails al cliente e historial de cambios de estado (el panel lista, detalla y actualiza estado; no notifica ni guarda historial).
- Edición de datos del cliente desde el panel.
- KPIs, badge de pendientes y exportaciones.
- Filtros por columna (CIF propio, razón social) y rango de fechas.
- Backend real y persistencia (el mock muta en memoria).
- Suite de tests E2E en el repo; la verificación es manual con el MCP de Playwright.

Si alguno de estos puntos se aborda, merece su propio documento/spec.
