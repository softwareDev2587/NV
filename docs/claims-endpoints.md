# Contrato de endpoints — Flujo público de reclamaciones (claims)

Documento de referencia para el equipo de backend. Describe los **seis endpoints** que consume el frontend de reclamaciones: los **tres endpoints públicos** del flujo de reclamación (`GET /claims/delivery-notes/verify`, `GET /claims/claim-reasons` y `POST /claims`) y los **tres endpoints privados** del panel de incidencias (`GET /claims/incidents`, `GET /claims/incidents/{id}` y `PUT /claims/incidents/{id}/status`, sección 6). Incluye el formato exacto de cada request/response, los códigos de error que la UI espera y las validaciones que ya se aplican en cliente.

> Estado actual: el frontend está implementado con mocks (`public.useClaimMocks = true`), incluidos el catálogo de motivos de incidencia y el panel de incidencias. Al activar el backend real solo se cambia el adaptador de los repositorios (`app/modules/claims/infra/claimRepository.ts` y `app/modules/claims/infra/incidentRepository.ts`); la UI no cambia. Adaptar los endpoints a este contrato minimiza el trabajo de integración.

---

## 1. Contexto general

| Aspecto          | Valor                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ruta pública     | `/claims` (sin sesión, no redirige a login)                                                                                                                           |
| Rutas privadas   | `/incidents` (listado) y `/incidents/[id]` (detalle) del panel de incidencias; requieren sesión y rol admin/comercial (sección 6)                                     |
| Módulo frontend  | `app/modules/claims/`                                                                                                                                                 |
| Base URL         | `NUXT_PUBLIC_API_BASE` (ej. `https://api.dominio.com/api`)                                                                                                            |
| Autenticación    | **No requerida**. Si el visitante tuviera sesión activa, el plugin añade `Authorization: Bearer <accessToken>`; el backend debe ignorarlo o aceptarlo, nunca exigirlo |
| Formato de datos | JSON `camelCase` en GET; `multipart/form-data` en POST                                                                                                                |
| Cliente HTTP     | `ofetch` (`$api`). Cualquier respuesta no `2xx` lanza excepción y se lee `error.data` con el contrato de error de la sección 2                                        |
| Charset          | `UTF-8` (las descripciones y nombres de fichero pueden contener acentos)                                                                                              |
| CORS             | Sí. La llamada sale del navegador: permitir métodos `GET, POST, PUT`, cabeceras `Content-Type, Authorization, Accept` y el origen del frontend                        |

### Flujo completo (4 pasos)

1. El usuario introduce el número de albarán → **`GET /claims/delivery-notes/verify`**.
2. Selecciona uno o varios productos del albarán (solo de la respuesta del paso 1).
3. Selecciona el **motivo de incidencia** (obligatorio, del catálogo → **`GET /claims/claim-reasons`**), describe la incidencia y adjunta fotos cuando el motivo lo exija.
4. Envía → **`POST /claims`** → pantalla de éxito con el `trackingNumber`.

No existen endpoints de listado, detalle o estado de reclamaciones dentro de este flujo público. El listado, el detalle y el cambio de estado viven en el **panel privado de incidencias** (sección 6).

---

## 2. Contrato común de errores

Todas las respuestas de error deben seguir este formato (definido en `app/modules/shared/infra/Error.ts`):

```ts
type ErrorResponse = {
  statusCode: number // Código HTTP
  timestamp: string // ISO 8601 UTC, ej. "2026-10-05T10:15:30.123Z"
  path: string // Ruta solicitada, ej. "/claims/delivery-notes/verify"
  method: string // "GET" | "POST"
  message: string // Mensaje legible para logs
  errorCode: string // Clave estable que el frontend usa para i18n
}
```

Ejemplo:

```json
{
  "statusCode": 404,
  "timestamp": "2026-10-05T10:15:30.123Z",
  "path": "/claims/delivery-notes/verify",
  "method": "GET",
  "message": "Delivery note not found",
  "errorCode": "DELIVERY_NOTE_NOT_FOUND"
}
```

### Códigos de error que la UI maneja hoy

| `errorCode`               | HTTP sugerido | Momento                                       | Comportamiento en la UI                                                                                |
| ------------------------- | ------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `DELIVERY_NOTE_NOT_FOUND` | `404`         | Paso 1, albarán inexistente o inválido        | Card roja con teléfono y email de contacto                                                             |
| `CLAIM_SUBMIT_FAILED`     | `500`         | Fallback si el POST falla **sin** `errorCode` | Toast genérico: «No hemos podido enviar tu reclamación»                                                |
| `INCIDENT_NOT_FOUND`      | `404`         | Panel privado: incidencia inexistente         | Toast «No encontramos esa incidencia» (detalle y PUT; en SPEC 03 vuelve al listado)                    |
| `INCIDENT_INVALID_STATUS` | `400`         | Panel privado: estado no válido en el PUT     | Toast «El estado indicado no es válido»; el estado mostrado no cambia                                  |
| _(cualquier otro)_        | `4xx`/`5xx`   | Errores no contemplados                       | Toast mostrando el propio `errorCode` como texto (si no existe traducción, se pinta la clave tal cual) |

Recomendaciones:

- **Siempre** incluir `errorCode` en errores de negocio; sin él, el POST cae al fallback y el GET muestra el código vacío.
- Añadir traducciones nuevas es barato en frontend (`app/modules/claims/ui/claims.es.ts`), así que se pueden acordar códigos más específicos: p. ej. `CLAIM_VALIDATION_ERROR` (`422`), `PHOTO_TOO_LARGE` (`413`), `RATE_LIMITED` (`429`), `DELIVERY_NOTE_INVALID_FORMAT` (`400`).
- El paso 1 distingue **solo** `DELIVERY_NOTE_NOT_FOUND`; cualquier otro error irá a toast.

---

## 3. `GET /claims/delivery-notes/verify`

Verifica que el albarán existe y devuelve su listado de productos para el paso 2.

- **Path:** `/claims/delivery-notes/verify`
- **Método:** `GET`
- **Autenticación:** no requerida
- **Fuente frontend:** `claimRepository.verifyDeliveryNote` · Query: `app/modules/claims/infra/queries/VerifyDeliveryNoteQuery.ts`

### Query params

| Parámetro            | Tipo     | Obligatorio | Descripción                                                                                                             |
| -------------------- | -------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `deliveryNoteNumber` | `string` | Sí          | Número de albarán. El frontend lo envía con `.trim()`. No impone formato; validarlo aquí es responsabilidad del backend |

### Respuesta `200 OK`

```ts
type DeliveryNoteDto = {
  deliveryNoteNumber: string // Eco del albarán consultado (el frontend no lo usa, pero se documenta)
  products: Array<{
    id: string // Identificador del producto. Enviar SIEMPRE como string
    name: string // Nombre comercial
    reference: string // Referencia/SKU visible al usuario
    units: number // Unidades servidas en el albarán
  }>
}
```

Ejemplo:

```json
{
  "deliveryNoteNumber": "2024-58321",
  "products": [
    { "id": "1", "name": "Aceite de oliva virgen extra 5L", "reference": "AOV-500", "units": 4 },
    { "id": "2", "name": "Jamón ibérico de cebo loncheado", "reference": "JB-100", "units": 10 },
    { "id": "3", "name": "Queso manchego curado 3kg", "reference": "QMC-300", "units": 2 },
    { "id": "4", "name": "Anchoas del Cantábrico 00", "reference": "ANC-050", "units": 12 }
  ]
}
```

Notas:

- `id` debe ser **único dentro del albarán** y estable: el paso 2 lo usa para seleccionar y el paso 3 como sufijo del campo de fotos.
- Si el albarán existe pero no tiene productos, devolver `products: []`. La UI lo mostrará sin opciones y no permitirá continuar.
- Ordenar `products` en backend (por referencia o como aparezca en el albarán); el frontend respeta el orden recibido.

### Respuesta `404 Not Found`

```json
{
  "statusCode": 404,
  "timestamp": "2026-10-05T10:15:30.123Z",
  "path": "/claims/delivery-notes/verify",
  "method": "GET",
  "message": "Delivery note not found",
  "errorCode": "DELIVERY_NOTE_NOT_FOUND"
}
```

La UI muestra la card roja «No encontramos ese albarán» con botones `tel:+34968863034` y `mailto:nicolasyvalero@nicolasyvalero.es`.

### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/delivery-notes/verify?deliveryNoteNumber=2024-58321" \
  -H "Accept: application/json"
```

---

## 4. `POST /claims`

Registra la reclamación con los productos seleccionados, la descripción de cada incidencia y las fotos adjuntas.

- **Path:** `/claims`
- **Método:** `POST`
- **Content-Type:** `multipart/form-data` (el navegador añade el `boundary`; el backend debe parsear multipart)
- **Autenticación:** no requerida
- **Fuente frontend:** `claimRepository.submitClaim` · Command: `app/modules/claims/infra/command/SubmitClaimCommand.ts`

### Campos del formulario

| Campo                | Tipo    | Obligatorio | Descripción                                                                                                                                |
| -------------------- | ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `deliveryNoteNumber` | texto   | Sí          | Número de albarán verificado en el paso 1 (con `.trim()`)                                                                                  |
| `items`              | texto   | Sí          | **String JSON** (no campo repetido) con el array de incidencias                                                                            |
| `photos_<productId>` | fichero | No          | Un campo por cada foto. El sufijo es el `id` del producto tal cual llegó en el verify. Puede repetirse varias veces para el mismo producto |

Contenido de `items`:

```json
[
  {
    "productId": "1",
    "incidentReasonId": "1",
    "description": "El envase llegó roto y perdió aceite"
  },
  {
    "productId": "3",
    "incidentReasonId": "3",
    "description": "Faltan 2 unidades de las 2 servidas"
  }
]
```

Notas:

- El frontend **no envía** `name`, `reference` ni `units` en el POST, aunque estén en el command; solo `productId`, `incidentReasonId` y `description`. El backend puede validar `productId` contra el albarán y recuperar el resto de su propia base de datos.
- `incidentReasonId` es el `id` del motivo elegido en el catálogo de la sección 5 (string). El backend debe validar que pertenece al catálogo activo.
- `description` va con `.trim()` y **nunca vacía** (el botón de envío está deshabilitado hasta que todas las descripciones estén rellenas).
- El número de items puede ser de 1 a N (todos los productos que el usuario seleccione del albarán).
- Los campos de foto usan el sufijo `photos_` + id. Si en el futuro los ids pudieran contener caracteres raros, acordar un formato seguro de sufijo. Las fotos **solo se envían** en motivos con foto (`damaged_or_defective` y `other_issue`); en el resto el bloque no se muestra y no se adjunta ningún `photos_<productId>`.

### Respuesta esperada

Se acepta cualquier `2xx`. Se recomienda `201 Created`:

```ts
type ClaimReceiptDto = {
  trackingNumber: string // Justificante mostrado en la pantalla de éxito
}
```

Ejemplo:

```json
{
  "trackingNumber": "RMA-123456"
}
```

Notas:

- El formato de `trackingNumber` no está fijado por el frontend (se pinta tal cual). El mock usa `RMA-` + 6 dígitos. **Confirmar formato definitivo con backend**: si se quiere que sea solo numérico o con otro prefijo, no hay cambio en frontend.
- Debe ser único y consultable (si en el futuro se añade página de estado).

### Errores esperados

| HTTP          | `errorCode`                          | Causa                                                                                                                     |
| ------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `400` / `422` | `CLAIM_VALIDATION_ERROR` (a acordar) | `items` malformado, motivo inválido, descripción vacía, foto ausente donde se exige, producto que no pertenece al albarán |
| `404`         | `DELIVERY_NOTE_NOT_FOUND`            | El albarán ya no existe en el momento del envío                                                                           |
| `413`         | `PHOTO_TOO_LARGE` (a acordar)        | Algún fichero supera el límite del servidor                                                                               |
| `429`         | `RATE_LIMITED` (a acordar)           | Demasiados envíos                                                                                                         |
| `500`         | `CLAIM_SUBMIT_FAILED`                | Error interno; la UI muestra el toast genérico                                                                            |

La UI actual trata el fallo del POST con un toast genérico usando `error.data?.errorCode || 'CLAIM_SUBMIT_FAILED'`. Cualquier `errorCode` nuevo se pintará tal cual hasta que se añada su traducción.

### Ejemplo `curl`

```bash
curl -X POST "${API_BASE}/claims" \
  -H "Accept: application/json" \
  -F 'deliveryNoteNumber=2024-58321' \
  -F 'items=[{"productId":"1","description":"El envase llegó roto"},{"productId":"3","description":"Faltan 2 unidades"}]' \
  -F 'photos_1=@./fotos/rotura-1.jpg' \
  -F 'photos_1=@./fotos/rotura-2.jpg' \
  -F 'photos_3=@./fotos/faltante.jpg'
```

---

## 5. `GET /claims/claim-reasons`

Devuelve el catálogo de motivos de incidencia del paso 3. La UI lo carga al entrar en el paso 3 y alimenta con él el select de motivo (obligatorio); también decide con estos códigos qué motivos exigen foto.

- **Path:** `/claims/claim-reasons`
- **Método:** `GET`
- **Autenticación:** no requerida
- **Fuente frontend:** `claimRepository.getClaimReasons` · DTO: `app/modules/claims/infra/dto/ClaimReasonDto.ts`

### Query params

Ninguno.

### Respuesta `200 OK`

Array plano (sin wrapper) de objetos:

```ts
type ClaimReasonDto = {
  id: string // Identificador del motivo. Enviar SIEMPRE como string
  incidentReason: string // Código estable en inglés (snake_case). No es texto para mostrar
}
```

Ejemplo:

```json
[
  { "id": "1", "incidentReason": "damaged_or_defective" },
  { "id": "2", "incidentReason": "incorrect_price" },
  { "id": "3", "incidentReason": "incorrect_quantity" },
  { "id": "4", "incidentReason": "not_what_i_ordered" },
  { "id": "5", "incidentReason": "product_has_not_arrived" },
  { "id": "6", "incidentReason": "other_issue" }
]
```

### Catálogo inicial de motivos

Contrato acordado con el frontend. La etiqueta visible se resuelve en cliente con la clave i18n `claims.reasons.<incidentReason>` (`app/modules/claims/ui/claims.es.ts`).

| `incidentReason`          | Significado en la UI                |
| ------------------------- | ----------------------------------- |
| `damaged_or_defective`    | Producto en mal estado o defectuoso |
| `incorrect_price`         | Precio erróneo                      |
| `incorrect_quantity`      | Cantidad o peso erróneo             |
| `not_what_i_ordered`      | No es lo que había pedido           |
| `product_has_not_arrived` | El producto no ha llegado           |
| `other_issue`             | Otra incidencia                     |

Notas:

- `incidentReason` es un **código estable**: no renombrar un código existente. Para cambiar la etiqueta visible basta con el frontend (i18n), sin tocar el backend.
- Si se añade un motivo nuevo, coordinarlo para añadir su etiqueta en `app/modules/claims/ui/claims.es.ts` y definir si exige foto; mientras no exista traducción, la UI mostraría la clave del código.
- `id` debe ser único y estable: el frontend lo usa como valor del select y lo envía en el POST como `incidentReasonId`.
- Los motivos `damaged_or_defective` y `other_issue` exigen **mínimo 1 foto**; en el resto la UI no muestra el bloque de fotos.
- Ordenar el catálogo en backend (orden de presentación en el selector); el frontend respeta el orden recibido.
- El frontend tolera campos extra en cada objeto por si el contrato crece.

### Errores esperados

No hay `errorCode` de negocio específico. Si la llamada falla (p. ej. `500`), se aplica el contrato común de la sección 2.

### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/claim-reasons" \
  -H "Accept: application/json"
```

---

## 6. Endpoints privados: panel de incidencias

Panel interno de gestión de incidencias. Una **incidencia** es un producto reclamado: una reclamación pública con N productos genera N incidencias independientes, cada una con su propio estado. El listado vive en `/incidents` y el detalle en `/incidents/[id]`.

### 6.1 Autenticación y roles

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

- Con mocks (`public.useClaimMocks = true`) no hay HTTP ni token real: la protección del cliente son los middleware de sesión (`auth.global`) y rol (`role`) en las rutas, y en el detalle (SPEC 03) el cambio de estado solo se ofrece al admin. El `401`/`403` real queda fijado en este contrato para el backend.

### Estados de la incidencia

| Código        | Etiqueta UI | Significado               |
| ------------- | ----------- | ------------------------- |
| `pending`     | Pendiente   | Estado inicial            |
| `in_progress` | En trámite  | En revisión por el equipo |
| `rejected`    | Rechazada   | Incidencia desestimada    |
| `closed`      | Cerrada     | Resuelta y cerrada        |

Los códigos son estables (inglés, snake_case); la etiqueta visible se resuelve en cliente con i18n (`claims.incidents.statuses.*`).

### 6.2 `GET /claims/incidents`

Listado paginado con filtros por columna.

- **Path:** `/claims/incidents`
- **Método:** `GET`
- **Autenticación:** Bearer (admin o comercial)
- **Fuente frontend:** `incidentRepository.getIncidents` · Query: `app/modules/claims/infra/queries/IncidentsQuery.ts`

#### Query params

| Parámetro     | Tipo                                                 | Obligatorio  | Descripción                                                                     |
| ------------- | ---------------------------------------------------- | ------------ | ------------------------------------------------------------------------------- |
| `page`        | `number`                                             | No (def. 1)  | Página solicitada (1-based)                                                     |
| `limit`       | `number`                                             | No (def. 10) | Tamaño de página                                                                |
| `client`      | `string`                                             | No           | Filtro «contiene» sobre el nombre del cliente, case-insensitive y con `.trim()` |
| `phoneNumber` | `string`                                             | No           | Filtro «contiene» sobre el teléfono del cliente, con `.trim()`                  |
| `dateFrom`    | `string` (`YYYY-MM-DD`)                              | No           | Día inicial del rango, inclusivo                                                |
| `dateTo`      | `string` (`YYYY-MM-DD`)                              | No           | Día final del rango, inclusivo                                                  |
| `status`      | `pending` \| `in_progress` \| `rejected` \| `closed` | No           | Igualdad exacta de estado                                                       |

Semántica:

- Orden de resultados: `createdAt` **descendente**.
- Rango de fechas por día local: una fila entra si su `createdAt` cae en un día `>= dateFrom` y `<= dateTo` (ambos extremos incluidos). El frontend envía `YYYY-MM-DD` y resetea a `page = 1` cuando cambia cualquier filtro.
- Los filtros son combinables entre sí (AND).

#### Respuesta `200 OK`

```ts
type IncidentsDto = {
  pagination: { total: number; page: number; limit: number } // total = filas filtradas
  items: Array<{
    id: string
    incidentNumber: string // INC-2026-0048
    clientName: string
    clientPhoneNumber: string // 968 080 770
    createdAt: string // ISO 8601
    status: 'pending' | 'in_progress' | 'rejected' | 'closed'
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
      "clientName": "Sabor Andaluz",
      "clientPhoneNumber": "968 080 770",
      "createdAt": "2026-10-10T08:34:00.000Z",
      "status": "pending"
    }
  ]
}
```

Notas:

- `items` puede ser `[]`; `pagination.total` cuenta las filas que cumplen los filtros, no la página.
- Si `page` queda fuera de rango, devolver `items: []` manteniendo la paginación solicitada.

#### Errores esperados

| HTTP  | `errorCode`    | Causa                       |
| ----- | -------------- | --------------------------- |
| `401` | `UNAUTHORIZED` | Sin token o sesión inválida |
| `403` | `FORBIDDEN`    | Rol sin permiso             |

#### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/incidents?page=1&limit=10&client=sabor&dateFrom=2026-10-01&dateTo=2026-10-10&status=pending" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

### 6.3 `GET /claims/incidents/{id}`

Detalle de una incidencia (consumido por la vista `/incidents/[id]`, SPEC 03).

- **Path:** `/claims/incidents/{id}`
- **Método:** `GET`
- **Autenticación:** Bearer (admin o comercial)
- **Fuente frontend:** `incidentRepository.getIncidentById` · DTO: `app/modules/claims/infra/dto/IncidentDetailDto.ts`

#### Path params

| Parámetro | Tipo     | Obligatorio | Descripción                                         |
| --------- | -------- | ----------- | --------------------------------------------------- |
| `id`      | `string` | Sí          | `id` de la incidencia, tal cual llegó en el listado |

#### Respuesta `200 OK`

```ts
type IncidentDetailDto = {
  id: string
  incidentNumber: string // INC-2026-0048
  deliveryNoteNumber: string // 2026-58321
  createdAt: string // ISO 8601 (fecha y hora)
  status: 'pending' | 'in_progress' | 'rejected' | 'closed'
  product: { name: string; reference: string; affectedUnits: number }
  incidentReason: string // código del catálogo claims.reasons.* (sección 5)
  description: string
  photos: Array<{ id: string; url: string; filename: string; sizeBytes: number }>
  client: {
    name: string // Sabor Andaluz
    companyName: string // SABOR ANDALUZ, C.B.
    reference: string // CLI-00552
    email: string
    phoneNumber: string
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
    "name": "Sabor Andaluz",
    "companyName": "SABOR ANDALUZ, C.B.",
    "reference": "CLI-00552",
    "email": "pedidos@example.com",
    "phoneNumber": "968 080 770"
  }
}
```

Notas:

- `photos` puede ser `[]`; `filename` es el nombre original del fichero y `sizeBytes` el tamaño en bytes (la UI lo formatea en `es-ES`).
- `url` debe ser una URL servible por el navegador (en el mock, rutas de `public/`).

#### Errores esperados

| HTTP  | `errorCode`          | Causa                                 |
| ----- | -------------------- | ------------------------------------- |
| `401` | `UNAUTHORIZED`       | Sin token o sesión inválida           |
| `403` | `FORBIDDEN`          | Rol sin permiso                       |
| `404` | `INCIDENT_NOT_FOUND` | No existe una incidencia con ese `id` |

#### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/incidents/1" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

### 6.4 `PUT /claims/incidents/{id}/status`

Actualiza el estado de una incidencia. Solo admin.

- **Path:** `/claims/incidents/{id}/status`
- **Método:** `PUT` (petición explícita; no `PATCH`)
- **Autenticación:** Bearer (solo admin)
- **Content-Type:** `application/json`
- **Fuente frontend:** `incidentRepository.updateIncidentStatus` · Command: `app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts`

#### Body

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

#### Respuesta `200 OK`

Devuelve el **detalle completo actualizado** (`IncidentDetailDto`, misma forma que la sección 6.3). La UI refresca con él el tag del detalle; al volver al listado, la fila refleja el nuevo estado.

#### Errores esperados

| HTTP  | `errorCode`               | Causa                                                  |
| ----- | ------------------------- | ------------------------------------------------------ |
| `400` | `INCIDENT_INVALID_STATUS` | `status` ausente o fuera de los cuatro códigos válidos |
| `401` | `UNAUTHORIZED`            | Sin token o sesión inválida                            |
| `403` | `FORBIDDEN`               | Rol distinto de admin                                  |
| `404` | `INCIDENT_NOT_FOUND`      | No existe una incidencia con ese `id`                  |

#### Ejemplo `curl`

```bash
curl -X PUT "${API_BASE}/claims/incidents/1/status" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "status": "in_progress" }'
```

Semilla del mock: 14 incidencias con fechas relativas a hoy y variedad de estados (pendiente, en trámite, rechazada y cerrada). El `PUT` muta la semilla en memoria: listado y detalle reflejan el cambio hasta recargar la página.

---

## 7. Validaciones que ya aplica el frontend

No sustituyen a la validación del backend; el backend debe revalidar todo.

| Regla                   | Valor                                                                 | Dónde  |
| ----------------------- | --------------------------------------------------------------------- | ------ |
| Albarán                 | No vacío (con `.trim()`)                                              | Paso 1 |
| Selección               | Mínimo 1 producto                                                     | Paso 2 |
| Descripción             | Obligatoria y no vacía (con `.trim()`) por cada producto seleccionado | Paso 3 |
| Motivo de incidencia    | Obligatorio (del catálogo de la sección 5)                            | Paso 3 |
| Fotos                   | Solo para `damaged_or_defective` y `other_issue`; mínimo 1            | Paso 3 |
| Máx. fotos por producto | 3                                                                     | Paso 3 |
| Tamaño máx. por foto    | 10 MB                                                                 | Paso 3 |
| Tipos aceptados         | `image/*` (`accept="image/*"`)                                        | Paso 3 |

Consecuencia para backend: una petición válida puede pesar fácilmente decenas de MB (hasta 3 × 10 MB por producto y solo en motivos con foto). Configurar el límite del parser multipart en consecuencia y responder `413` con `errorCode` si se excede. Se recomienda compresión/redimensionado en cliente como mejora futura, no está implementado.

---

## 8. Tipos TypeScript de referencia

Extraídos del código actual para que el backend vea el contrato exacto.

```ts
// app/modules/claims/infra/queries/VerifyDeliveryNoteQuery.ts
type VerifyDeliveryNoteQuery = {
  deliveryNoteNumber: string
}

// app/modules/claims/infra/dto/DeliveryNoteDto.ts
type DeliveryNoteProductDto = {
  id: string
  name: string
  reference: string
  units: number
}

type DeliveryNoteDto = {
  deliveryNoteNumber: string
  products: DeliveryNoteProductDto[]
}

// app/modules/claims/infra/command/SubmitClaimCommand.ts
type SubmitClaimItemCommand = {
  product: ClaimProduct // solo se envía product.id
  incidentReasonId: string // id del motivo del catálogo (claim-reasons)
  description: string
  photos: File[]
}

type SubmitClaimCommand = {
  deliveryNoteNumber: string
  items: SubmitClaimItemCommand[]
}

// app/modules/claims/infra/dto/ClaimReceiptDto.ts
type ClaimReceiptDto = {
  trackingNumber: string
}

// app/modules/claims/infra/dto/ClaimReasonDto.ts
type ClaimReasonDto = {
  id: string
  incidentReason: string
}

// app/modules/claims/infra/queries/IncidentsQuery.ts
type IncidentsQuery = {
  page?: number
  limit?: number
  client?: string
  phoneNumber?: string
  dateFrom?: string // YYYY-MM-DD
  dateTo?: string // YYYY-MM-DD
  status?: IncidentStatusDto
}

// app/modules/claims/infra/command/UpdateIncidentStatusCommand.ts
type UpdateIncidentStatusCommand = {
  status: IncidentStatusDto
}

// app/modules/claims/infra/dto/IncidentDto.ts
type IncidentStatusDto = 'pending' | 'in_progress' | 'rejected' | 'closed'

type IncidentDto = {
  id: string
  incidentNumber: string
  clientName: string
  clientPhoneNumber: string
  createdAt: string
  status: IncidentStatusDto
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
    name: string
    companyName: string
    reference: string
    email: string
    phoneNumber: string
  }
}
```

Ficheros fuente implicados:

- `app/modules/claims/infra/claimsApiPaths.ts` — rutas `/claims/delivery-notes/verify`, `/claims/claim-reasons`, `/claims` y `/claims/incidents[...]`
- `app/modules/claims/infra/claimRepository.ts` — llamadas HTTP del flujo público, construcción del multipart y mapeo DTO → dominio
- `app/modules/claims/infra/incidentRepository.ts` — llamadas HTTP del panel privado (listado, detalle y estado) y mapeo DTO → dominio
- `app/modules/claims/infra/mock/incidentMock.ts` — mock del panel: semilla, filtros, paginación, detalle y mutación de estado en memoria
- `app/modules/claims/infra/dto/` — DTOs de respuesta (`IncidentDto.ts`, `IncidentDetailDto.ts`)
- `app/modules/claims/ui/composables/useClaimFlow.ts` — flujo público, validaciones y manejo de errores
- `app/modules/claims/ui/composables/useIncidents.ts` — listado privado: filtros con debounce, paginación y manejo de errores
- `app/modules/shared/infra/Error.ts` — contrato de error
- `specs/01-reclamaciones-publicas.md` — spec funcional del flujo público
- `specs/02-incidencias-endpoints-y-listado.md` — spec funcional del panel de incidencias

---

## 9. Peticiones y recomendaciones para backend

1. **Mantener las rutas** `GET /claims/delivery-notes/verify`, `GET /claims/claim-reasons` y `POST /claims`; cualquier cambio obliga a tocar `claimsApiPaths.ts` y el repositorio.
2. **Rate limiting y anti-enumeración** en `verify` (endpoint público con datos de albarán): limitar por IP, validar formato del albarán antes de consultar y usar siempre el mismo `errorCode`/mensaje para «no existe» y «formato inválido».
3. **Confirmar formato definitivo del `trackingNumber`** (`RMA-123456` en el mock) y su longitud máxima, para dimensionar la UI de éxito.
4. **Idempotencia en `POST /claims`**: valorar una `Idempotency-Key` o deduplicación por `deliveryNoteNumber + productId` para evitar reclamaciones duplicadas por doble clic o reintentos de red. El frontend no reintenta automáticamente hoy.
5. **Validar pertenencia** de cada `productId` al `deliveryNoteNumber` y de cada `incidentReasonId` al catálogo (`claim-reasons`) en el POST.
6. **Revalidar fotos**: tipo, tamaño y cantidad, devolviendo `413`/`422` con `errorCode`.
7. **Parsear `items` como JSON string** y tolerar campos extra dentro de cada objeto (p. ej. ignorar `name` o `reference` si en el futuro se envían).
8. **Devolver siempre JSON** (también en errores) con el contrato de la sección 2 y `Content-Type: application/json`.
9. **CORS**: permitir el origen del frontend y las cabeceras `Content-Type`, `Authorization`, `Accept`; `multipart/form-data` con `Authorization` dispara preflight `OPTIONS`.
10. **Timestamps** en ISO 8601 con zona UTC en el contrato de error.
11. **Catálogo de motivos** (`claim-reasons`): devolver un array plano con `id` (string) e `incidentReason` (código estable, sin localizar); mantener los `id` estables (el POST envía `incidentReasonId`) y acordar los códigos nuevos para añadir su etiqueta i18n y definir si exigen foto.
12. **Panel de incidencias (endpoints privados)**: exigir `Authorization: Bearer` en los tres y aplicar los roles por endpoint (lectura para admin/comercial, `PUT` solo admin), devolviendo `401`/`403` con el contrato común de la sección 2.
13. **Replicar la semántica del listado**: filtros «contiene» case-insensitive en `client`/`phoneNumber`, rango inclusivo por día en `dateFrom`/`dateTo` (`YYYY-MM-DD`, día local), igualdad en `status`, orden `createdAt` descendente y paginación por `page`/`limit` con `total` filtrado.
14. **Estado de la incidencia**: persistirlo de forma real (el mock solo lo muta en memoria hasta recargar) y devolver en el `PUT` el detalle completo actualizado, no solo el estado.

---

## 10. Fuera de alcance de este contrato

- Notificaciones/emails al cliente e historial de cambios de estado del panel de incidencias (el panel lista, detalla y actualiza estado; no notifica).
- Consulta de estado por `trackingNumber` (página pública de seguimiento).
- Token de sesión para el paso 1 (se valoró y quedó descartado por ahora).
- Persistencia del flujo al refrescar (estado en memoria).
- Lectura/decodificación del QR que abre `/claims` o prerrelleno del albarán.

Si alguno de estos puntos se aborda, merece su propio documento/spec.
