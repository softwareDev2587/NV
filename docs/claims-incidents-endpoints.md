# Contrato de endpoints — Panel privado de incidencias (claims/incidents)

Documento de referencia para el equipo de backend. Describe los **seis endpoints privados** que consume el panel de incidencias del frontend: el listado (`GET /claims/incidents`), el detalle (`GET /claims/incidents/{id}`), el cambio de estado (`PUT /claims/incidents/{id}/status`) y los tres de comentarios internos (`POST`, `PUT` y `DELETE` sobre `/claims/incidents/{id}/comments`). Es autocontenido: incluye autenticación y roles, estados, contrato común de errores, semilla del mock y tipos TypeScript.

> ¿Primera lectura? El contexto de negocio, los flujos completos (público y privado) y el ciclo de vida de las incidencias están en [`docs/claims-flujo-funcional.md`](./claims-flujo-funcional.md): este contrato define el **cómo**; el documento funcional, el **qué** y el **por qué**.

> El flujo público de reclamaciones (`GET /claims/delivery-notes/verify`, `GET /claims/claim-reasons` y `POST /claims`) se documenta aparte, en [`docs/claims-endpoints.md`](./claims-endpoints.md).

> Estado actual: el frontend usa el **backend real** por defecto (`public.useClaimMocks = false`). Los mocks son opcionales (`NUXT_PUBLIC_USE_CLAIM_MOCKS=true`) y solo cambian el adaptador del repositorio (`app/modules/claims/infra/incidentRepository.ts`); la UI no cambia. Contrato alineado con el backend final (SPEC 11).

---

## 1. Contexto general

Una **incidencia** es un producto reclamado: una reclamación pública con N productos genera N incidencias independientes, cada una con su propio estado. El listado vive en `/incidents` y el detalle en `/incidents/[id]`.

| Aspecto          | Valor                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Rutas privadas   | `/incidents` (listado) y `/incidents/[id]` (detalle); requieren sesión y rol admin/comercial                                   |
| Módulo frontend  | `app/modules/claims/`                                                                                                          |
| Base URL         | `NUXT_PUBLIC_API_BASE` (ej. `https://api.dominio.com/api`)                                                                     |
| Autenticación    | **Requerida**: `Authorization: Bearer <accessToken>` en los seis endpoints (ver sección 3)                                     |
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
  message: string | string[] // Mensaje técnico para logs (la UI no lo muestra)
  errorCode: string // Clave estable que el frontend usa para i18n
  errors?: Record<string, string[]> // Solo en 400 de validación: errores por campo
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

| `errorCode`                        | HTTP sugerido | Momento                                                             | Comportamiento en la UI                                                                         |
| ---------------------------------- | ------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `INCIDENT_NOT_FOUND`               | `404`         | Incidencia inexistente (detalle y PUT)                              | Toast «La incidencia no existe o ha sido eliminada.»; en el detalle vuelve al listado           |
| `INCIDENT_INVALID_STATUS`          | `400`         | PUT con estado ausente o fuera de los cuatro válidos                | Toast «El estado indicado no es válido»; el estado mostrado no cambia                           |
| `INCIDENT_COMMENT_INVALID`         | `400`         | Comentario ausente, vacío tras `trim()` o de más de 1000 caracteres | Toast «El comentario no es válido.»; la lista no cambia                                         |
| `INCIDENT_COMMENT_NOT_FOUND`       | `404`         | PUT o DELETE de un comentario inexistente                           | Toast «El comentario no existe o ha sido eliminado.»; la lista no cambia                        |
| `error.nyv.common.unauthorized`    | `401`         | Sin token o sesión inválida/expirada                                | El plugin intenta refrescar el token; si falla, cierra la sesión y redirige a `/login`          |
| `error.nyv.common.forbidden`       | `403`         | Rol sin permiso (`coordinator`, `read_only`, o no admin en el PUT)  | Toast «No tienes permisos para realizar esta acción.»                                           |
| `error.nyv.common.bad_request`     | `400`         | Parámetros de query inválidos (p. ej. `limit` fuera de 1–100)       | Toast «Validación fallida (faltan campos o tipo inválido).»; `errors` trae el detalle por campo |
| _(cualquier otro con `errorCode`)_ | `4xx`/`5xx`   | Errores no contemplados                                             | Toast con la traducción si existe; si no, el propio `errorCode` como texto                      |
| _(sin `errorCode`, p. ej. red)_    | —             | Fallo de red o respuesta sin contrato                               | Toast «No hemos podido completar la operación. Inténtalo de nuevo.»                             |

Resolución en el frontend (`useIncidentErrorToast`): con `errorCode`, si existe `claims.incidents.errors.<errorCode>` se usa esa clave; si no, el código tal cual, de modo que `error.nyv.common.*` se traduce con `shared.es.ts`. Sin `errorCode`, `claims.incidents.errors.generic`.

Recomendaciones:

- **Siempre** incluir `errorCode` en errores de negocio.
- Los códigos `error.nyv.common.*` pueden cambiar en backend; si pasan a `UNAUTHORIZED`/`FORBIDDEN`, bastaría con añadir dos claves a `claims.incidents.errors`.

---

## 3. Autenticación y roles

- Los seis endpoints son **privados**: exigen sesión válida con `Authorization: Bearer <accessToken>`.
- `app/plugins/api.ts` inyecta el token automáticamente en toda llamada de `$api`. Ante un `401`, intenta refrescar el token; si el refresco falla, cierra la sesión y redirige a `/login`.
- Roles por endpoint:

| Endpoint                                      | Método      | Roles permitidos                          |
| --------------------------------------------- | ----------- | ----------------------------------------- |
| `/claims/incidents`                           | GET         | `admin`, `commercial`                     |
| `/claims/incidents/{id}`                      | GET         | `admin`, `commercial`                     |
| `/claims/incidents/{id}/status`               | PUT         | `admin`                                   |
| `/claims/incidents/{id}/comments`             | POST        | `admin`                                   |
| `/claims/incidents/{id}/comments/{commentId}` | PUT, DELETE | `admin`, **solo el autor del comentario** |

- Un admin que intenta editar o borrar un comentario ajeno recibe `403 error.nyv.common.forbidden`. El comercial lee los comentarios en el detalle, pero no puede crearlos, editarlos ni borrarlos.
- Los roles `coordinator` y `read_only` reciben `403` en los seis endpoints; el middleware de rol del frontend ya limita las rutas a `admin` y `commercial`.
- Errores de seguridad (contrato común de la sección 2):

| HTTP  | `errorCode`                     | Causa                                              |
| ----- | ------------------------------- | -------------------------------------------------- |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida/expirada               |
| `403` | `error.nyv.common.forbidden`    | Sesión válida, pero el rol no permite la operación |

- Con mocks (`public.useClaimMocks = true`) no hay HTTP ni token real: la protección del cliente son los middleware de sesión (`auth.global`) y rol (`role`) en las rutas, y en el detalle el cambio de estado solo se ofrece al admin.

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
| `limit`   | `number`                                             | No (def. 10) | Tamaño de página, de **1 a 100**; fuera de rango → `400 error.nyv.common.bad_request` con `errors`                  |
| `client`  | `string`                                             | No           | Búsqueda única «contiene» sobre `String(idClient)`, `name`, `businessName` y `cif`, case-insensitive, con `.trim()` |
| `status`  | `pending` \| `in_progress` \| `rejected` \| `closed` | No           | Igualdad exacta de estado                                                                                           |

Semántica:

- `client` coincide si el término está contenido en `String(idClient)`, `name` (nombre comercial), `businessName` (razón social) o `cif`. La comparación es case-insensitive y se aplica `.trim()` al término. Los caracteres `%` y `_` se buscan **de forma literal**.
- Los filtros son combinables entre sí (AND) y cambiar cualquiera resetea a `page = 1` en el frontend.
- Orden de resultados: `createdAt` **descendente**.
- `pagination.total` cuenta las filas que cumplen los filtros, no la página. Si `page` queda fuera de rango, devolver `items: []` manteniendo la paginación solicitada.

### Respuesta `200 OK`

```ts
type IncidentsDto = {
  pagination: { total: number; page: number; limit: number } // total = filas filtradas
  items: Array<{
    id: string // UUID
    incidentNumber: string // INC-2026-0048
    createdAt: string // ISO 8601
    status: 'pending' | 'in_progress' | 'rejected' | 'closed'
    client: {
      idClient: number // ID numérico del cliente (el mismo que en la tabla de clientes)
      name: string | null // nombre comercial
      businessName: string | null // razón social
      cif: string | null // CIF
      phone: string | null // teléfono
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
      "id": "0b9c1f4e-7a63-4a49-8d0e-5f2c3a1b9e10",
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
- `name`, `businessName`, `cif` y `phone` pueden llegar a `null`: son los **datos actuales de la ficha ERP** del cliente. La UI pinta `-` en cada celda nula, y el avatar usa `name ?? businessName ?? ''` como texto alternativo.
- Los campos `businessName` y `phone` están alineados con la API de clientes.

### Errores esperados

| HTTP  | `errorCode`                     | Causa                                                                            |
| ----- | ------------------------------- | -------------------------------------------------------------------------------- |
| `400` | `error.nyv.common.bad_request`  | Parámetros inválidos (`limit` fuera de 1–100, `page` no numérico…), con `errors` |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida                                                      |
| `403` | `error.nyv.common.forbidden`    | Rol sin permiso                                                                  |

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
| `id`      | `string` | Sí          | UUID de la incidencia, tal cual llegó en el listado |

### Respuesta `200 OK`

```ts
type IncidentCommentDto = {
  id: string // UUID
  text: string
  createdAt: string
  updatedAt: string | null
  author: { id: string; name: string }
}

type IncidentDetailDto = {
  id: string // UUID
  incidentNumber: string // INC-2026-0048
  deliveryNoteSeries: string // PS26
  deliveryNoteNumber: string // 3074 (solo dígitos); la UI muestra «PS26 / 3074»
  createdAt: string // ISO 8601 (fecha y hora)
  status: 'pending' | 'in_progress' | 'rejected' | 'closed'
  product: { name: string; reference: string; affectedUnits: number } // affectedUnits admite decimales
  incidentReason: string // código del catálogo claims.reasons.*
  description: string
  photos: Array<{ id: string; url: string; filename: string; sizeBytes: number }>
  comments: Array<{
    id: string // UUID
    text: string // 1–1000 caracteres, con saltos de línea
    createdAt: string // ISO 8601 UTC
    updatedAt: string | null // null si nunca se editó; la UI muestra «editado»
    author: { id: string; name: string } // usuario que lo creó (nombre completo)
  }> // más recientes primero (createdAt desc); puede ser []
  client: {
    idClient: number // ID numérico del cliente
    name: string | null // nombre comercial
    businessName: string | null // razón social
    cif: string | null // CIF
    email: string | null // puede contener varias direcciones separadas por ';'
    phone: string | null // teléfono
  }
}
```

Ejemplo:

```json
{
  "id": "0b9c1f4e-7a63-4a49-8d0e-5f2c3a1b9e10",
  "incidentNumber": "INC-2026-0048",
  "deliveryNoteSeries": "PS26",
  "deliveryNoteNumber": "3074",
  "createdAt": "2026-10-10T08:34:00.000Z",
  "status": "pending",
  "product": {
    "name": "Aceite de oliva virgen extra 1 L  ",
    "reference": "AOVE-001 ",
    "affectedUnits": 2.5
  },
  "incidentReason": "damaged_or_defective",
  "description": "Al recibir el pedido, hemos detectado que una de las botellas de aceite de oliva estaba rota...",
  "comments": [
    {
      "id": "6f1d2c3a-5b7e-4c1a-9d2e-1a2b3c4d5e6f",
      "text": "Ya está tramitada la devolución.",
      "createdAt": "2026-10-10T10:20:00.000Z",
      "updatedAt": null,
      "author": { "id": "3c1b8f0e-2d4a-4f6b-8a1c-9e7d5b3a2c10", "name": "Marta Gestora Ruiz" }
    }
  ],
  "photos": [
    {
      "id": "1",
      "url": "https://bucket.s3.eu-west-1.amazonaws.com/claims/<uuid>/<uuid>/<uuid>.jpg",
      "filename": "producto-dañado.jpg",
      "sizeBytes": 1843200
    },
    {
      "id": "2",
      "url": "https://bucket.s3.eu-west-1.amazonaws.com/claims/<uuid>/<uuid>/<uuid>.heic",
      "filename": "IMG_0001.HEIC",
      "sizeBytes": 2457600
    }
  ],
  "client": {
    "idClient": 552,
    "name": "Sabor Andaluz",
    "businessName": "SABOR ANDALUZ, C.B.",
    "cif": "E-30012345",
    "email": "pedidos@example.com; compras@example.com",
    "phone": "968 080 770"
  }
}
```

Notas:

- `comments` puede ser `[]`. Backend lo ordena por `createdAt` descendente y la UI no reordena. El autor sale del token, nunca del body. La UI muestra «Editar» y «Eliminar» solo si `author.id` coincide con el id del usuario de sesión (el backend lo valida igualmente con `403`).
- `photos` puede ser `[]`; `filename` es el nombre original del fichero y `sizeBytes` el tamaño en bytes (la UI lo formatea en `es-ES`).
- `url` es una **URL pública de S3** (en el mock, rutas de `public/`). Las rutas llevan tres UUID y no se pueden adivinar, pero no caducan: cualquiera con el enlace ve la foto (mismas condiciones que los avatares). Pendiente de producto: aceptarlo o pasar a URL firmadas; el frontend no cambia en ningún caso.
- **Fotos HEIC/HEIF:** no se ven fuera de Safari. Ante cualquier imagen que falle al cargar (`@error`), la UI sustituye la miniatura y la vista del modal por un recuadro «Vista previa no disponible» con un enlace «Descargar» (`href=url`, `target="_blank"`, `download=filename`). Se mantienen el nombre y el peso. No se convierte HEIC a JPEG.
- `client.name`, `businessName`, `cif`, `email` y `phone` pueden ser `null` (datos actuales de la ficha ERP); la UI pinta `-`.
- `client.email` puede traer **varias direcciones separadas por `;`**. El mapper de dominio las parte (`emails: string[]`, recortadas y sin vacíos; `null` → `[]`) y la UI pinta un `mailto:` por dirección, o `-` si no hay ninguna.
- `product.affectedUnits` puede tener decimales: la UI lo formatea en `es-ES` («2,5 unidades») y usa el singular solo con exactamente `1`.
- `product.name` y `product.reference` pueden llegar con espacios al final (ERP); el mapper aplica `trim()`.
- `description` conserva los saltos de línea simples (`whitespace-pre-line`) y se pinta como texto: el HTML no se interpreta.
- `client` no incluye referencia comercial: la UI ya no muestra «Referencia del cliente»; se identifica al cliente con `idClient`, nombre comercial, razón social y CIF.

### Errores esperados

| HTTP  | `errorCode`                     | Causa                                 |
| ----- | ------------------------------- | ------------------------------------- |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida           |
| `403` | `error.nyv.common.forbidden`    | Rol sin permiso                       |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese UUID |

### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/incidents/0b9c1f4e-7a63-4a49-8d0e-5f2c3a1b9e10" \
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

Devuelve el **detalle completo actualizado** (`IncidentDetailDto`, misma forma que la sección 6, **incluido `comments`**). La UI refresca con él el tag del detalle y conserva la lista de comentarios; al volver al listado, la fila refleja el nuevo estado.

### Errores esperados

| HTTP  | `errorCode`                     | Causa                                                  |
| ----- | ------------------------------- | ------------------------------------------------------ |
| `400` | `INCIDENT_INVALID_STATUS`       | `status` ausente o fuera de los cuatro códigos válidos |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida                            |
| `403` | `error.nyv.common.forbidden`    | Rol distinto de admin                                  |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese `id`                  |

### Ejemplo `curl`

```bash
curl -X PUT "${API_BASE}/claims/incidents/0b9c1f4e-7a63-4a49-8d0e-5f2c3a1b9e10/status" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "status": "in_progress" }'
```

---

## 7.1. `POST /claims/incidents/{id}/comments`

Crea un comentario interno en la incidencia. Solo admin; el autor es el usuario del token.

- **Path:** `/claims/incidents/{id}/comments`
- **Método:** `POST`
- **Autenticación:** Bearer (solo admin)
- **Content-Type:** `application/json`
- **Fuente frontend:** `incidentRepository.createIncidentComment` · Command: `app/modules/claims/infra/command/CreateIncidentCommentCommand.ts`

```ts
type CreateIncidentCommentCommand = {
  text: string // 1–1000 caracteres tras trim()
}
```

Respuesta `200 OK` (o `201`): el **detalle completo actualizado** (`IncidentDetailDto`, con `comments`).

| HTTP  | `errorCode`                     | Causa                                                |
| ----- | ------------------------------- | ---------------------------------------------------- |
| `400` | `INCIDENT_COMMENT_INVALID`      | `text` ausente, vacío tras `trim()` o de más de 1000 |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida                          |
| `403` | `error.nyv.common.forbidden`    | Rol distinto de admin                                |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese `id`                |

```bash
curl -X POST "${API_BASE}/claims/incidents/${INCIDENT_ID}/comments" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "text": "Ya está tramitada la devolución." }'
```

---

## 7.2. `PUT /claims/incidents/{id}/comments/{commentId}`

Edita el texto de un comentario. Solo admin y **solo su autor**. Backend rellena `updatedAt`.

- **Fuente frontend:** `incidentRepository.updateIncidentComment` · Command: `app/modules/claims/infra/command/UpdateIncidentCommentCommand.ts`
- **Body:** `{ "text": string }` (mismas reglas que el `POST`)
- **Respuesta `200 OK`:** el detalle completo actualizado.

| HTTP  | `errorCode`                     | Causa                                                        |
| ----- | ------------------------------- | ------------------------------------------------------------ |
| `400` | `INCIDENT_COMMENT_INVALID`      | `text` ausente, vacío tras `trim()` o de más de 1000         |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida                                  |
| `403` | `error.nyv.common.forbidden`    | Rol distinto de admin, o el usuario no es el autor           |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese `id`                        |
| `404` | `INCIDENT_COMMENT_NOT_FOUND`    | No existe un comentario con ese `commentId` en la incidencia |

```bash
curl -X PUT "${API_BASE}/claims/incidents/${INCIDENT_ID}/comments/${COMMENT_ID}" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "text": "Devolución tramitada y confirmada con el cliente." }'
```

---

## 7.3. `DELETE /claims/incidents/{id}/comments/{commentId}`

Borra un comentario. Solo admin y **solo su autor**. Sin body.

- **Fuente frontend:** `incidentRepository.deleteIncidentComment`
- **Respuesta `200 OK`:** el detalle completo actualizado (no `204`: la UI sustituye el detalle con la respuesta).
- **Errores:** `401`, `403` (rol o no autor), `404 INCIDENT_NOT_FOUND` y `404 INCIDENT_COMMENT_NOT_FOUND`, como en la sección 7.2.

```bash
curl -X DELETE "${API_BASE}/claims/incidents/${INCIDENT_ID}/comments/${COMMENT_ID}" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

---

## 8. Semilla del mock

Con `public.useClaimMocks = true`, el panel se alimenta de `app/modules/claims/infra/mock/incidentMock.ts`. Los valores son de ejemplo; el backend real devolverá los suyos. `idClient` reutiliza el número de las referencias actuales (`CLI-00552` → `552`).

| Cliente                 | `idClient` | Nombre comercial (`name`) | Razón social (`businessName`)   | CIF (`cif`) | Email (`email`)                          | Teléfono (`phone`) |
| ----------------------- | ---------- | ------------------------- | ------------------------------- | ----------- | ---------------------------------------- | ------------------ |
| Sabor Andaluz           | 552        | Sabor Andaluz             | SABOR ANDALUZ, C.B.             | E-30012345  | pedidos@example.com; compras@example.com | 968 080 770        |
| Hostelería El Roble     | 417        | Hostelería El Roble       | HOSTELERÍA EL ROBLE, S.L.       | B-29456789  | compras@elroble.example                  | 952 210 334        |
| Distribuciones Marbella | 398        | Distribuciones Marbella   | DISTRIBUCIONES MARBELLA, S.L.U. | B-29873456  | pedidos@dmarbella.example                | 951 448 902        |
| Supermercados La Vega   | 312        | Supermercados La Vega     | SUPERMERCADOS LA VEGA, S.A.     | A-18056789  | central@lavega.example                   | 958 667 201        |
| Restaurante Puerto Azul | 471        | Restaurante Puerto Azul   | PUERTO AZUL HOSTELERÍA, S.L.    | B-04012345  | cocina@puertoazul.example                | 950 334 118        |
| Bar Sin Datos           | 603        | Bar Sin Datos             | `null`                          | `null`      | `null`                                   | `null`             |

Notas:

- 14 incidencias con fechas relativas a hoy y variedad de estados (pendiente, en trámite, rechazada y cerrada).
- `deliveryNoteSeries: 'PS26'` y `deliveryNoteNumber` solo con dígitos en todo el detalle.
- Casos para los datos reales del ERP: «Bar Sin Datos» (`businessName`, `cif`, `email` y `phone` a `null`), «Sabor Andaluz» (dos emails separados por `;`), `affectedUnits` de `2.5` (`INC-2026-0047`) y `0.5` (`INC-2026-0046`), y nombre/referencia de producto con espacios finales.
- `INC-2026-0041` incluye una foto `IMG_0001.HEIC` cuya `url` no carga, para ver el recuadro alternativo.
- Comentarios: `INC-2026-0048` (id `1`) trae tres (uno del usuario de sesión, otro de un gestor ajeno y uno editado) y `INC-2026-0046` (id `3`) uno ajeno; el resto, `comments: []`. El autor «propio» se resuelve al usuario de sesión. `POST`, `PUT` y `DELETE` de comentarios mutan la semilla en memoria; sobre un comentario ajeno responden `403 error.nyv.common.forbidden`, sobre un `commentId` inexistente `404 INCIDENT_COMMENT_NOT_FOUND`, y con texto vacío o de más de 1000 caracteres `400 INCIDENT_COMMENT_INVALID`.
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
  name: string | null // nombre comercial
  businessName: string | null // razón social
  cif: string | null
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
  id: string // UUID
  incidentNumber: string
  deliveryNoteSeries: string
  deliveryNoteNumber: string
  createdAt: string
  status: IncidentStatusDto
  product: { name: string; reference: string; affectedUnits: number }
  incidentReason: string
  description: string
  photos: IncidentPhotoDto[]
  comments: IncidentCommentDto[] // más recientes primero
  client: {
    idClient: number
    name: string | null
    businessName: string | null
    cif: string | null
    email: string | null // puede contener varias direcciones separadas por ';'
    phone: string | null
  }
}

// app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts
type UpdateIncidentStatusCommand = {
  status: IncidentStatusDto
}

// app/modules/claims/infra/command/CreateIncidentCommentCommand.ts y UpdateIncidentCommentCommand.ts
type CreateIncidentCommentCommand = { text: string } // 1–1000 caracteres tras trim()
type UpdateIncidentCommentCommand = { text: string }
```

Ficheros fuente implicados:

- `app/modules/claims/infra/claimsApiPaths.ts` — rutas `/claims/incidents[...]`
- `app/modules/claims/infra/incidentRepository.ts` — llamadas HTTP del panel privado (listado, detalle y estado) y mapeo DTO → dominio
- `app/modules/claims/infra/mock/incidentMock.ts` — mock del panel: semilla de clientes con `idClient`/CIF, filtros, paginación, detalle y mutación de estado en memoria
- `app/modules/claims/infra/dto/` — DTOs del panel (`IncidentDto.ts`, `IncidentDetailDto.ts`)
- `app/modules/claims/infra/queries/IncidentsQuery.ts` — parámetros del listado
- `app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts` — body del PUT
- `app/modules/claims/infra/command/CreateIncidentCommentCommand.ts` y `UpdateIncidentCommentCommand.ts` — bodies de los comentarios
- `app/modules/claims/ui/composables/useIncidents.ts` — listado privado: filtros con debounce, paginación y manejo de errores
- `app/modules/claims/ui/composables/useIncidentDetail.ts` — detalle: carga, cambio de estado y comentarios
- `app/modules/claims/ui/composables/useIncidentErrorToast.ts` — resolución del toast de error del panel (clave específica, código tal cual o `generic`)
- `app/modules/claims/ui/components/IncidentPhotoFallback.vue` — recuadro alternativo para fotos que no cargan
- `app/modules/claims/ui/components/IncidentDetailComments.vue` y `IncidentDetailPhotos.vue` — zona de comentarios y columna de miniaturas
- `app/modules/shared/infra/Error.ts` — contrato de error
- `specs/02-incidencias-endpoints-y-listado.md` — spec funcional del panel de incidencias
- `specs/03-detalle-incidencia.md` — spec funcional del detalle
- `specs/04-listado-incidencias-datos-cliente.md` — spec funcional de los datos de cliente y la separación de documentos
- `specs/11-panel-incidencias-contrato-backend.md` — alineación del panel con el contrato final de backend
- `specs/12-comentarios-detalle-incidencia.md` — comentarios internos y nuevo layout del detalle

---

## 10. Peticiones y recomendaciones para backend

1. **Exigir `Authorization: Bearer`** en los seis endpoints y devolver `401`/`403` con el contrato común de la sección 2 (`error.nyv.common.*`).
2. **Aplicar los roles por endpoint**: lectura para `admin`/`commercial`; el `PUT` de estado solo para `admin`; `coordinator` y `read_only` reciben `403`.
3. **Replicar la semántica del listado**: `client` busca por coincidencia parcial case-insensitive (con `.trim()`) sobre `String(idClient)`, `name`, `businessName` y `cif`; `status` por igualdad exacta; ambos combinables con AND.
4. **Orden y paginación**: `createdAt` descendente y paginación por `page`/`limit` (1–100) con `total` filtrado (no el de la página).
5. **`idClient` numérico**: es el mismo identificador que usa la tabla de clientes; no la referencia comercial antigua.
6. **Persistir el estado de la incidencia** de forma real (el mock solo lo muta en memoria hasta recargar).
7. **Devolver en el `PUT` de estado y en las mutaciones de comentarios el detalle completo actualizado** (con `comments`), no solo el estado ni un `204`.
8. **Devolver siempre JSON** (también en errores) con el contrato de la sección 2 y `Content-Type: application/json`.
9. **Timestamps** en ISO 8601 con zona UTC tanto en respuestas como en errores.
10. **Alinear nombres con la API de clientes** (`businessName`, `phone`); el detalle no devuelve referencia comercial.
11. **Comentarios:** tomar el autor del token, ordenar `comments` por `createdAt` descendente, rellenar `updatedAt` al editar y responder `403` si quien edita o borra no es el autor. Confirmar los códigos `INCIDENT_COMMENT_INVALID` e `INCIDENT_COMMENT_NOT_FOUND` y que `author.id` coincide con el id del perfil de sesión.

---

## 11. Fuera de alcance de este contrato

- Notificaciones/emails al cliente e historial de cambios de estado (el panel lista, detalla y actualiza estado; no notifica ni guarda historial).
- Adjuntos o menciones en los comentarios, historial de ediciones y paginación de comentarios.
- Edición de datos del cliente desde el panel.
- KPIs, badge de pendientes y exportaciones.
- Filtros por columna (CIF propio, razón social) y rango de fechas.
- Backend real y persistencia (el mock muta en memoria).
- Suite de tests E2E en el repo; la verificación es manual con el MCP de Playwright.

Si alguno de estos puntos se aborda, merece su propio documento/spec.
