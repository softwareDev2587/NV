# Contrato de endpoints — Flujo público de reclamaciones (claims)

Documento de referencia para el equipo de backend. Describe los **tres endpoints públicos** (contrato final de backend, rama `feature/UN_8001_claims`) que consume el frontend de reclamaciones: `GET /claims/delivery-notes/verify`, `GET /claims/claim-reasons` y `POST /claims`. Incluye el formato exacto de cada request/response, los códigos de error que la UI espera y las validaciones que ya se aplican en cliente.

> ¿Primera lectura? El contexto de negocio, los flujos completos (público y privado) y el ciclo de vida de las incidencias están en [`docs/claims-flujo-funcional.md`](./claims-flujo-funcional.md): este contrato define el **cómo**; el documento funcional, el **qué** y el **por qué**.

> El panel privado de incidencias (`GET /claims/incidents`, `GET /claims/incidents/{id}` y `PUT /claims/incidents/{id}/status`) se documenta aparte, en [`docs/claims-incidents-endpoints.md`](./claims-incidents-endpoints.md).

> Estado actual: el frontend consume el **backend real** por defecto (`public.useClaimMocks = false`; variable `NUXT_PUBLIC_USE_CLAIM_MOCKS`). Los mocks (`app/modules/claims/infra/mock/claimMock.ts`) son opcionales: se activan con `NUXT_PUBLIC_USE_CLAIM_MOCKS=true` para desarrollar sin backend y reproducir el 422 inline (ver sección 8). El panel de incidencias usa su propio mock (`incidentMock.ts`), descrito en el documento privado.

---

## 1. Contexto general

| Aspecto          | Valor                                                                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ruta pública     | `/claims` (sin sesión, no redirige a login)                                                                                                                                                                              |
| Módulo frontend  | `app/modules/claims/`                                                                                                                                                                                                    |
| Base URL         | `NUXT_PUBLIC_API_BASE` (ej. `https://api.dominio.com/api`)                                                                                                                                                               |
| Autenticación    | **No requerida**. Si el visitante tuviera sesión activa, el plugin añade `Authorization: Bearer <accessToken>`; el backend debe ignorarlo o aceptarlo, nunca exigirlo                                                    |
| Formato de datos | JSON `camelCase` en GET; `multipart/form-data` en POST                                                                                                                                                                   |
| Identificadores  | `id` de producto y de motivo son **UUID** (string)                                                                                                                                                                       |
| Cliente HTTP     | `ofetch` (`$api`). Cualquier respuesta no `2xx` lanza excepción y se lee `error.data` con el contrato de error de la sección 2                                                                                           |
| Charset          | `UTF-8` (las descripciones y nombres de fichero pueden contener acentos)                                                                                                                                                 |
| CORS             | Sí. Métodos `GET, POST, PUT`; cabeceras `Content-Type, Authorization, Accept, Idempotency-Key`; origen del frontend. Para leer `Retry-After` hay que exponerla (`exposedHeaders: ['Retry-After']`, pendiente en backend) |

### Flujo completo (4 pasos)

1. El usuario introduce la **serie y el número** de albarán → **`GET /claims/delivery-notes/verify`**.
2. Selecciona uno o varios productos del albarán (solo de la respuesta del paso 1, máximo 100).
3. Selecciona el **motivo** (**`GET /claims/claim-reasons`**), indica las **unidades afectadas**, describe la incidencia y adjunta fotos cuando el motivo lo exija.
4. Envía → **`POST /claims`** (con `Idempotency-Key`) → pantalla de éxito con el `trackingNumber`.

No existen endpoints de listado, detalle o estado de reclamaciones dentro de este flujo público. Esas operaciones viven en el **panel privado de incidencias**, documentado en [`docs/claims-incidents-endpoints.md`](./claims-incidents-endpoints.md).

---

## 2. Contrato común de errores

Todas las respuestas de error siguen este formato (definido en `app/modules/shared/infra/Error.ts`):

```ts
type ErrorResponse = {
  statusCode: number // Código HTTP
  timestamp: string // ISO 8601 UTC, ej. "2026-11-05T10:15:30.123Z"
  path: string // Ruta solicitada, ej. "/claims/delivery-notes/verify"
  method: string // "GET" | "POST"
  message: string | string[] // Técnico, en inglés. La UI NO lo muestra
  errorCode: string // Clave estable que el frontend usa para i18n
  errors?: Record<string, string[]> // Solo en 422: errores por campo
}
```

Ejemplo (422):

```json
{
  "statusCode": 422,
  "timestamp": "2026-11-05T10:15:30.123Z",
  "path": "/claims",
  "method": "POST",
  "message": "Validation failed",
  "errorCode": "CLAIM_VALIDATION_ERROR",
  "errors": { "items.1.affectedUnits": ["affectedUnits must not be greater than units"] }
}
```

### Catálogo de `errorCode` del flujo público

| `errorCode`               | HTTP  | Momento                         | Comportamiento en la UI                                                                             |
| ------------------------- | ----- | ------------------------------- | --------------------------------------------------------------------------------------------------- |
| `DELIVERY_NOTE_NOT_FOUND` | `404` | Verify (paso 1) o POST          | Verify: card roja con teléfono y email. POST: toast «El albarán ya no está disponible…»             |
| `CLAIM_VALIDATION_ERROR`  | `422` | POST                            | Toast «Revisa los campos marcados» + errores inline por producto y campo (ver abajo)                |
| `PHOTO_TOO_LARGE`         | `413` | POST                            | Toast «Alguna foto supera los 10 MB o el total supera los 100 MB»                                   |
| `RATE_LIMITED`            | `429` | Verify y POST                   | Toast «Has hecho demasiados intentos. Espera {seconds} segundos…» (`Retry-After`, 60 s por defecto) |
| `CLAIM_SUBMIT_FAILED`     | `500` | POST, o error de red sin código | Toast «No hemos podido registrar tu reclamación. Inténtalo de nuevo en unos minutos»                |
| _(cualquier otro)_        | —     | Errores no contemplados         | Toast con el propio `errorCode` (si no hay traducción `claims.errors.<code>`, se pinta la clave)    |

### Claves de `errors` en el 422

La UI se basa en la **clave**, nunca en el texto del `message`:

| Clave                              | Efecto en la UI                                             |
| ---------------------------------- | ----------------------------------------------------------- |
| `items.{i}.productId`              | Aviso en la card del producto `i` (ya no se puede reclamar) |
| `items.{i}.incidentReasonId`       | Error bajo «Motivo» de esa card                             |
| `items.{i}.affectedUnits`          | Error bajo «Unidades afectadas» de esa card                 |
| `items.{i}.description`            | Error bajo «Descripción» de esa card                        |
| `photos_<productId>`               | Error en el bloque de fotos de esa card                     |
| `general`, `items`, `photos`       | Solo toast                                                  |
| `Idempotency-Key`                  | Solo toast; el frontend descarta la clave y genera otra     |
| _(campos de archivo desconocidos)_ | Solo toast                                                  |

`{i}` es el índice del array `items` **tal como se envió**. El error de un campo se borra al editarlo; los de un producto, al deseleccionarlo.

### Rate limits

- Aplican a `verify` y a `POST /claims`; la ventana de ambos es de **60 segundos** (límite por instancia del servidor).
- La respuesta `429` lleva la cabecera `Retry-After` (segundos). El frontend la lee de `error.response.headers`; si no llega o no es legible (hoy CORS no la expone), usa **60 segundos**.

---

## 3. `GET /claims/delivery-notes/verify`

Verifica que el albarán existe y devuelve su listado de productos para el paso 2.

- **Path:** `/claims/delivery-notes/verify`
- **Método:** `GET`
- **Autenticación:** no requerida
- **Fuente frontend:** `claimRepository.verifyDeliveryNote` · Query: `app/modules/claims/infra/queries/VerifyDeliveryNoteQuery.ts`

### Query params

| Parámetro            | Tipo     | Obligatorio | Descripción                                                                                                                                         |
| -------------------- | -------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deliveryNoteSeries` | `string` | Sí          | Serie del albarán (ej. `PS26`). El frontend la envía en **mayúsculas** y con `.trim()`. Backend la compara de forma exacta y también la normalizará |
| `deliveryNoteNumber` | `string` | Sí          | Número del albarán (ej. `3074`). Solo dígitos (`/^\d+$/`), con `.trim()`. Backend ignora los ceros a la izquierda                                   |

### Respuesta `200 OK`

```ts
type DeliveryNoteDto = {
  deliveryNoteSeries: string // Serie normalizada. El frontend la usa en el subtítulo y en el POST
  deliveryNoteNumber: string // Número normalizado, sin ceros a la izquierda. Ídem
  products: Array<{
    id: string // UUID del producto
    name: string // Nombre comercial (puede traer espacios al final; el frontend aplica trim)
    reference: string // Referencia/SKU (ídem)
    units: number // Unidades servidas, con decimales (ej. 2.5)
  }>
}
```

Ejemplo:

```json
{
  "deliveryNoteSeries": "PS26",
  "deliveryNoteNumber": "3074",
  "products": [
    {
      "id": "3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1001",
      "name": "Aceite de oliva virgen extra 5L ",
      "reference": "AOV-500",
      "units": 4
    },
    {
      "id": "3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1003",
      "name": "Queso manchego curado 3kg",
      "reference": "QMC-300",
      "units": 2.5
    }
  ]
}
```

Notas:

- `id` es único dentro del albarán y estable: el paso 2 lo usa para seleccionar y el paso 3 como sufijo del campo de fotos.
- El verify devuelve **todas las líneas**, aunque ya se hayan reclamado antes (no hay límite acumulado entre reclamaciones).
- Si el albarán existe pero no tiene productos, devolver `products: []`. La UI muestra «Este albarán no tiene productos que se puedan reclamar.» y no permite continuar.
- El frontend respeta el orden recibido y no admite más de **100** productos seleccionados.

### Respuesta `404 Not Found`

```json
{
  "statusCode": 404,
  "timestamp": "2026-11-05T10:15:30.123Z",
  "path": "/claims/delivery-notes/verify",
  "method": "GET",
  "message": "Delivery note not found",
  "errorCode": "DELIVERY_NOTE_NOT_FOUND"
}
```

La UI muestra la card roja «No encontramos ningún albarán con esa serie y número» con botones `tel:+34968863034` y `mailto:nicolasyvalero@nicolasyvalero.es`.

### Respuesta `429 Too Many Requests`

`errorCode: RATE_LIMITED` con cabecera `Retry-After`. Ver «Rate limits» en la sección 2.

### Ejemplo `curl`

```bash
curl -X GET "${API_BASE}/claims/delivery-notes/verify?deliveryNoteSeries=PS26&deliveryNoteNumber=3074" \
  -H "Accept: application/json"
```

---

## 4. `POST /claims`

Registra la reclamación con los productos seleccionados, las unidades afectadas, la descripción de cada incidencia y las fotos adjuntas.

- **Path:** `/claims`
- **Método:** `POST`
- **Content-Type:** `multipart/form-data` (el navegador añade el `boundary`; el frontend **no** lo fija a mano)
- **Cabecera `Idempotency-Key`:** UUID generado por el frontend (`crypto.randomUUID()`)
- **Autenticación:** no requerida
- **Fuente frontend:** `claimRepository.submitClaim` · Command: `app/modules/claims/infra/command/SubmitClaimCommand.ts`

### Campos del formulario

| Campo                | Tipo    | Obligatorio | Descripción                                                                                                              |
| -------------------- | ------- | ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `deliveryNoteSeries` | texto   | Sí          | Serie **normalizada devuelta por el verify** (no la tecleada)                                                            |
| `deliveryNoteNumber` | texto   | Sí          | Número **normalizado devuelto por el verify**                                                                            |
| `items`              | texto   | Sí          | **String JSON** (no campo repetido) con el array de incidencias, de 1 a 100 elementos                                    |
| `photos_<productId>` | fichero | No          | Un campo por foto, añadido con `append(key, file, file.name)`. El sufijo es el UUID del producto. Repetible por producto |

Contenido de `items`:

```json
[
  {
    "productId": "3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1001",
    "incidentReasonId": "7a0d9c11-0000-4000-8000-000000000001",
    "affectedUnits": 1,
    "description": "El envase llegó roto y perdió aceite"
  },
  {
    "productId": "3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1003",
    "incidentReasonId": "7a0d9c11-0000-4000-8000-000000000003",
    "affectedUnits": 0.5,
    "description": "Faltan 0,5 kg de los 2,5 servidos"
  }
]
```

Notas:

- **`affectedUnits` es obligatorio** en cada item: `number` mayor que 0, como máximo `units` de esa línea y con decimales. El frontend lo envía como número (no string) y arranca vacío, sin precarga.
- El frontend envía solo `productId`, `incidentReasonId`, `affectedUnits` y `description`; `name`, `reference` y `units` los recupera backend de su base de datos.
- `incidentReasonId` es el UUID del motivo del catálogo de la sección 5; backend valida que pertenece al catálogo activo.
- `description`: entre 1 y **2000** caracteres tras `.trim()`.
- Una misma línea no puede repetirse dentro de una reclamación, pero sí reclamarse en reclamaciones distintas (sin límite acumulado).
- Las fotos solo se envían en motivos con foto (`damaged_or_defective` y `other_issue`).

### Reglas de fotos

| Regla                 | Valor                                                                                |
| --------------------- | ------------------------------------------------------------------------------------ |
| Tipos                 | JPEG, PNG, WEBP y HEIC/HEIF (`image/heic`, `image/heif` o extensión `.heic`/`.heif`) |
| Tamaño por foto       | 10 MB                                                                                |
| Fotos por producto    | 3                                                                                    |
| Fotos por reclamación | 20                                                                                   |
| Tamaño total          | 100 MB                                                                               |

### Idempotencia

- El frontend genera la clave al pulsar `Enviar` si no hay una vigente.
- Los **reintentos manuales** (tras un 500 o un error de red) reutilizan la **misma** clave.
- La clave se descarta si cambia cualquier dato (serie, número, selección, borradores), tras un `201` y si el 422 trae `errors["Idempotency-Key"]`.
- No hay reintento automático.

### Respuesta esperada

`201 Created`:

```ts
type ClaimReceiptDto = {
  trackingNumber: string // `RMA-` + al menos 6 dígitos. Justificante de la pantalla de éxito
}
```

```json
{ "trackingNumber": "RMA-123456" }
```

### Errores

| HTTP  | `errorCode`               | Causa                                                                                         |
| ----- | ------------------------- | --------------------------------------------------------------------------------------------- |
| `422` | `CLAIM_VALIDATION_ERROR`  | Validación por campo (ver claves de `errors` en la sección 2)                                 |
| `404` | `DELIVERY_NOTE_NOT_FOUND` | El albarán ya no existe al enviar                                                             |
| `413` | `PHOTO_TOO_LARGE`         | Alguna foto o el total superan el límite                                                      |
| `429` | `RATE_LIMITED`            | Demasiados envíos (con `Retry-After`)                                                         |
| `500` | `CLAIM_SUBMIT_FAILED`     | Error interno. También es el fallback de la UI si el error no trae `errorCode` (error de red) |

### Ejemplo `curl`

```bash
curl -X POST "${API_BASE}/claims" \
  -H "Accept: application/json" \
  -H "Idempotency-Key: 0b9f6d58-2c1f-4f9e-8a4d-5c1e3a7b9d10" \
  -F 'deliveryNoteSeries=PS26' \
  -F 'deliveryNoteNumber=3074' \
  -F 'items=[{"productId":"3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1001","incidentReasonId":"7a0d9c11-0000-4000-8000-000000000001","affectedUnits":1,"description":"El envase llegó roto"}]' \
  -F 'photos_3f1c2a54-8b7e-4d1a-9c52-0a6d5e7b1001=@./fotos/rotura-1.jpg'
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
  id: string // Identificador del motivo. UUID (string). Enviar tal cual
  incidentReason: string // Código estable en inglés (snake_case). No es texto para mostrar
}
```

Ejemplo:

```json
[
  { "id": "7a0d9c11-0000-4000-8000-000000000001", "incidentReason": "damaged_or_defective" },
  { "id": "7a0d9c11-0000-4000-8000-000000000002", "incidentReason": "incorrect_price" },
  { "id": "7a0d9c11-0000-4000-8000-000000000003", "incidentReason": "incorrect_quantity" },
  { "id": "7a0d9c11-0000-4000-8000-000000000004", "incidentReason": "not_what_i_ordered" },
  { "id": "7a0d9c11-0000-4000-8000-000000000005", "incidentReason": "product_has_not_arrived" },
  { "id": "7a0d9c11-0000-4000-8000-000000000006", "incidentReason": "other_issue" }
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
- Los ids reales son los UUID del catálogo de backend; los del mock son solo de ejemplo.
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

## 6. Validaciones que ya aplica el frontend

No sustituyen a la validación del backend; el backend debe revalidar todo.

| Regla                | Valor                                                                                         | Dónde  |
| -------------------- | --------------------------------------------------------------------------------------------- | ------ |
| Serie                | No vacía (con `.trim()`); se pasa a mayúsculas al escribir                                    | Paso 1 |
| Número               | Solo dígitos (`/^\d+$/`, con `.trim()`)                                                       | Paso 1 |
| Selección            | De 1 a 100 productos                                                                          | Paso 2 |
| Motivo de incidencia | Obligatorio (del catálogo de la sección 5)                                                    | Paso 3 |
| Unidades afectadas   | Obligatorias, mayores que 0 y como máximo `units` (decimales admitidos)                       | Paso 3 |
| Descripción          | Entre 1 y 2000 caracteres tras `.trim()`                                                      | Paso 3 |
| Fotos                | Solo para `damaged_or_defective` y `other_issue`; mínimo 1                                    | Paso 3 |
| Tipos de foto        | JPEG, PNG, WEBP, HEIC/HEIF                                                                    | Paso 3 |
| Límites de fotos     | 10 MB por foto, 3 por producto, 20 por reclamación y 100 MB en total (se valida en ese orden) | Paso 3 |

Consecuencia para backend: una petición válida puede llegar a los 100 MB. Configurar el límite del parser multipart en consecuencia y responder `413 PHOTO_TOO_LARGE` si se excede. No hay compresión ni conversión HEIC en cliente.

---

## 7. Tipos TypeScript de referencia

```ts
// app/modules/claims/infra/queries/VerifyDeliveryNoteQuery.ts
type VerifyDeliveryNoteQuery = {
  deliveryNoteSeries: string
  deliveryNoteNumber: string // solo dígitos
}

// app/modules/claims/infra/dto/DeliveryNoteDto.ts
type DeliveryNoteProductDto = {
  id: string // UUID
  name: string
  reference: string
  units: number // admite decimales
}

type DeliveryNoteDto = {
  deliveryNoteSeries: string // normalizada
  deliveryNoteNumber: string // normalizado, sin ceros a la izquierda
  products: DeliveryNoteProductDto[]
}

// app/modules/claims/infra/command/SubmitClaimCommand.ts
type SubmitClaimItemCommand = {
  product: ClaimProduct // solo se envía product.id
  incidentReasonId: string // UUID del motivo (claim-reasons)
  affectedUnits: number // > 0 y <= units
  description: string
  photos: File[]
}

type SubmitClaimCommand = {
  deliveryNoteSeries: string // normalizada del verify
  deliveryNoteNumber: string // normalizado del verify
  idempotencyKey: string // cabecera Idempotency-Key
  items: SubmitClaimItemCommand[]
}

// app/modules/claims/infra/dto/ClaimReceiptDto.ts
type ClaimReceiptDto = {
  trackingNumber: string
}

// app/modules/claims/infra/dto/ClaimReasonDto.ts
type ClaimReasonDto = {
  id: string // UUID
  incidentReason: string
}

// app/modules/shared/infra/Error.ts
type Error = {
  statusCode: number
  timestamp: string
  path: string
  method: string
  message: string | string[]
  errorCode: string
  errors?: Record<string, string[]>
}
```

Ficheros fuente implicados:

- `app/modules/claims/infra/claimsApiPaths.ts` — rutas `/claims/delivery-notes/verify`, `/claims/claim-reasons` y `/claims`
- `app/modules/claims/infra/claimRepository.ts` — llamadas HTTP, multipart, cabecera `Idempotency-Key` y mapeo DTO → dominio
- `app/modules/claims/infra/mock/claimMock.ts` — mock opcional del flujo público
- `app/modules/claims/infra/dto/` — DTOs públicos
- `app/modules/claims/domain/` — `DeliveryNote`, `ClaimLimits`, `ClaimValidationErrors`
- `app/modules/claims/ui/composables/useClaimFlow.ts` — flujo público, idempotencia, validaciones y manejo de errores
- `app/modules/shared/infra/Error.ts` — contrato de error
- `specs/01-reclamaciones-publicas.md` y `specs/10-reclamaciones-publicas-contrato-backend.md` — specs del flujo público

---

## 8. Mocks opcionales

Con `NUXT_PUBLIC_USE_CLAIM_MOCKS=true` (por defecto `false`), el repositorio usa `claimMock.ts`:

| Caso                             | Resultado                                                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Verify con número `99999`        | `404 DELIVERY_NOTE_NOT_FOUND`                                                                                        |
| Verify con número `11111`        | `products: []`                                                                                                       |
| Verify con cualquier otro número | 4 productos con UUID (uno con `units: 2.5`, otro con espacio final); el número se normaliza sin ceros a la izquierda |
| POST con `affectedUnits > units` | `422 CLAIM_VALIDATION_ERROR` con `errors["items.{i}.affectedUnits"]`                                                 |
| POST válido                      | `RMA-` + 6 dígitos                                                                                                   |

---

## 9. Peticiones y recomendaciones para backend

1. **Mantener las rutas** `GET /claims/delivery-notes/verify`, `GET /claims/claim-reasons` y `POST /claims`.
2. **CORS:** añadir `exposedHeaders: ['Retry-After']` (pendiente) y aceptar la cabecera `Idempotency-Key`.
3. **Normalizar la serie con `toUpperCase()`** en verify y POST, para cualquier cliente.
4. **Anti-enumeración** en `verify`: mismo `errorCode`/mensaje para «no existe» y «formato inválido».
5. **Validar pertenencia** de cada `productId` al albarán y de cada `incidentReasonId` al catálogo.
6. **Revalidar fotos** (tipo, tamaño, cantidad y total) con `413`/`422`.
7. **Parsear `items` como JSON string** y tolerar campos extra dentro de cada objeto.
8. **Devolver siempre JSON** (también en errores) con el contrato de la sección 2.
9. **Timestamps** en ISO 8601 UTC.
10. **Catálogo de motivos:** array plano con `id` (UUID) e `incidentReason` (código estable); mantener los `id` estables.

---

## 10. Fuera de alcance de este contrato

- Notificaciones/emails al cliente e historial de cambios: el flujo público registra la reclamación; su gestión posterior vive en el panel privado (ver [`docs/claims-incidents-endpoints.md`](./claims-incidents-endpoints.md)).
- Consulta de estado por `trackingNumber` (página pública de seguimiento).
- Token de sesión para el paso 1 (descartado por ahora).
- Persistencia del flujo al refrescar (estado en memoria).
- Lectura/decodificación del QR que abre `/claims` o prerrelleno de serie y número.
- Reintento automático, compresión de fotos y conversión de HEIC en cliente.

Si alguno de estos puntos se aborda, merece su propio documento/spec.
