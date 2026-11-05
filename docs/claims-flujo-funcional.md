# Documento funcional — Flujo de reclamaciones (claims) e incidencias (incidents)

Documento de referencia para el equipo de backend. Explica el **comportamiento de negocio** del módulo de reclamaciones en sus dos mitades: el **flujo público** (`/claims`), donde un cliente registra una reclamación desde el QR de un albarán, y el **panel privado** (`/incidents`), donde el equipo interno consulta y resuelve las incidencias resultantes.

> Pack completo para backend. Este documento explica el negocio; los otros dos fijan el contrato técnico exacto:
>
> | Documento                                                               | Contenido                                                                                       | Usar para                                              |
> | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
> | [`docs/claims-flujo-funcional.md`](./claims-flujo-funcional.md) (este)  | Actores, flujos, reglas de negocio, qué debe persistir el backend, ciclo de vida y trazabilidad | Entender el _qué_ y el _por qué_ antes de implementar  |
> | [`docs/claims-endpoints.md`](./claims-endpoints.md)                     | Contrato de los 3 endpoints públicos                                                            | Implementar `verify`, `claim-reasons` y `POST /claims` |
> | [`docs/claims-incidents-endpoints.md`](./claims-incidents-endpoints.md) | Contrato de los 3 endpoints privados                                                            | Implementar listado, detalle y cambio de estado        |
>
> Si este documento y un contrato discrepan en payloads, query params o códigos, **manda el contrato**.

> Estado actual: el frontend está implementado con mocks (`public.useClaimMocks = true`). Al activar el backend real solo cambia el adaptador del repositorio (`app/modules/claims/infra/claimRepository.ts` e `incidentRepository.ts`); la UI no cambia. Este documento describe el **sistema objetivo**, no el mock (el detalle de qué cambia está en la [sección 12](#12-mock-vs-realidad)).

**Resumen en una frase:** un cliente anónimo reclama uno o varios productos de un albarán desde `/claims`; al enviar se registra una reclamación que genera **una incidencia por producto** en estado `pending`; el equipo interno (admin/comercial) las consulta en `/incidents` y solo el admin cambia su estado.

---

## 1. Propósito y cómo leer este documento

- **Audiencia:** equipo de backend (implementación de los 6 endpoints), y como referencia para producto/QA.
- **Qué es:** la historia funcional completa — actores, pasos, qué persiste el sistema, reglas, ciclo de vida y puntos que requieren decisión.
- **Qué no es:** no sustituye a los contratos. Los payloads, query params, tipos TypeScript, ejemplos `curl` y códigos HTTP viven en los dos documentos de contrato.
- **Orden de lectura recomendado:** este documento → contrato público → contrato privado.
- **Base:** specs `01-reclamaciones-publicas.md`, `02-incidencias-endpoints-y-listado.md`, `03-detalle-incidencia.md` y `04-listado-incidencias-datos-cliente.md`, contrastadas con la implementación actual del frontend para que los flujos aquí descritos coincidan con lo que la UI espera de verdad.

---

## 2. Glosario de dominio

| Término                                   | Definición                                                                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Albarán** (delivery note)               | Documento de entrega con número visible (ej. `2024-58321`) que contiene los productos servidos y sus unidades. El cliente lo recibe con un QR que abre el flujo público.                                                  |
| **Reclamación** (claim)                   | Registro enviado por el cliente desde el flujo público. Agrupa los productos reclamados de un mismo albarán y se identifica con un `trackingNumber`.                                                                      |
| **Incidencia** (incident)                 | Unidad de gestión interna: **un producto reclamado**. Una reclamación con N productos genera N incidencias independientes, cada una con su propio estado y su propio `incidentNumber`.                                    |
| **Producto afectado**                     | Producto del albarán sobre el que se reclama. En el panel se muestra con nombre, referencia y cantidad afectada.                                                                                                          |
| **Motivo** (`incidentReason`)             | Causa de la incidencia, elegida de un catálogo de códigos estables en inglés (ej. `damaged_or_defective`). Dos de los motivos exigen fotos (ver [anexo A](#a-catálogo-de-motivos)).                                       |
| **Catálogo de motivos** (`claim-reasons`) | Lista cerrada de motivos que el flujo público carga en el paso 3. Los `id` deben ser únicos y estables: el POST envía `incidentReasonId`. Las etiquetas visibles las pone el frontend (i18n).                             |
| **Fotos adjuntas**                        | Imágenes que el cliente adjunta a una incidencia. Máximo 3 por producto, 10 MB por fichero; solo se admiten en motivos que las exigen.                                                                                    |
| **`trackingNumber`**                      | Justificante de la reclamación que se muestra al cliente en la pantalla de éxito. En el mock tiene el formato `RMA-` + 6 dígitos (formato definitivo a confirmar).                                                        |
| **`incidentNumber`**                      | Número visible de la incidencia en el panel privado. En el mock `INC-2026-0048` (formato a confirmar).                                                                                                                    |
| **Cliente**                               | Empresa receptora del pedido, con `idClient` (numérico, el mismo que usa la tabla de clientes), nombre comercial, razón social, CIF, email y teléfono. El flujo público es anónimo: el cliente se **deriva del albarán**. |

---

## 3. Actores, canales y roles

| Actor                           | Canal                            | Descripción                                                                                                                      |
| ------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Cliente / visitante anónimo** | QR del albarán → `/claims`       | No necesita sesión. Si tuviera sesión activa, el token viaja en la petición, pero el backend **no debe exigirlo** ni rechazarlo. |
| **Admin**                       | `/incidents` y `/incidents/[id]` | Consulta incidencias y es el **único rol** que puede cambiar el estado.                                                          |
| **Comercial** (`commercial`)    | `/incidents` y `/incidents/[id]` | Consulta listado y detalle en modo lectura; no ve los controles de estado.                                                       |
| **Backend**                     | API de los 6 endpoints           | Registra la reclamación, crea las incidencias, las sirve al panel y persiste los cambios de estado.                              |

| Ruta / operación                    | Sesión | Roles                 | Protección en frontend                              | Protección en backend                    |
| ----------------------------------- | ------ | --------------------- | --------------------------------------------------- | ---------------------------------------- |
| `/claims`                           | No     | Cualquiera            | Ruta pública (`publicRoutes`)                       | Endpoints públicos sin auth              |
| `/incidents`                        | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role`                   | Bearer + rol → `401`/`403`               |
| `/incidents/[id]`                   | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role`                   | Bearer + rol → `401`/`403`               |
| `PUT /claims/incidents/{id}/status` | Sí     | `admin`               | `canUpdateStatus` oculta los controles al comercial | Bearer + rol `admin` → `403` si no lo es |

Comportamiento de seguridad que ya asume el frontend:

- **Sin sesión** en rutas privadas → redirección a `/login` (middleware global).
- **Con sesión pero rol no permitido** → redirección a `/` (middleware de rol).
- **`401` en cualquier llamada privada** → `app/plugins/api.ts` intenta refrescar el token; si el refresco falla, cierra la sesión y redirige a `/login`.
- **`403`** → la UI lo pinta como error de negocio (toast); el backend debe reservar `403` para rol insuficiente.

---

## 4. Modelo conceptual y relaciones

```mermaid
erDiagram
    DELIVERY_NOTE ||--o{ PRODUCT : "contiene"
    DELIVERY_NOTE }o--|| CLIENT : "pertenece a"
    CLAIM }o--|| DELIVERY_NOTE : "reclama sobre"
    CLAIM ||--|{ INCIDENT : "genera (1 por producto reclamado)"
    INCIDENT }o--|| PRODUCT : "afecta a"
    INCIDENT }o--|| CLAIM_REASON : "se clasifica con"
    INCIDENT ||--o{ PHOTO : "adjunta"
    INCIDENT }o--|| CLIENT : "se asocia a"

    CLAIM {
        string trackingNumber
    }
    INCIDENT {
        string incidentNumber
        string status
    }
    CLAIM_REASON {
        string id
        string incidentReason
    }
    CLIENT {
        number idClient
        string businessName
        string cif
    }
```

Implicaciones para backend (lo más importante del modelo):

1. **Una reclamación genera N incidencias** (N ≥ 1): una por cada producto reclamado. No existe reclamación sin incidencias.
2. La incidencia **nace en estado `pending`** en el momento del `POST /claims` público.
3. El `POST` público **no envía datos del cliente** (solo albarán, productos, motivos, descripciones y fotos): el backend deriva el cliente del albarán.
4. La incidencia es la unidad que ve el panel privado; **hoy no existe un endpoint que exponga la reclamación completa** (solo se devuelve `trackingNumber` al cliente). La entidad «reclamación» es interna del backend.
5. El **catálogo de motivos es global** (no depende del albarán), con códigos estables; las etiquetas visibles son responsabilidad del frontend (i18n `claims.reasons.*`).
6. Las **fotos pertenecen a una incidencia** y el detalle las sirve con `url`, `filename` y `sizeBytes`.

---

## 5. Flujo público de reclamaciones (E2E)

Ruta única `/claims` (layout `claim`, `robots: noindex`), sin sesión, con 4 pasos y **estado en memoria**: si el usuario refresca, el flujo se pierde y vuelve al paso 1. El QR solo abre la URL; su lectura/prerrelleno no está implementado en el frontend.

```mermaid
sequenceDiagram
    actor Cliente
    participant UI as Frontend (/claims)
    participant API as Backend

    Cliente->>UI: Escanea el QR y abre /claims
    UI->>API: GET /claims/delivery-notes/verify?deliveryNoteNumber=...
    API-->>UI: 200 { products[] } o 404 DELIVERY_NOTE_NOT_FOUND
    Cliente->>UI: Selecciona productos (mínimo 1)
    UI->>API: GET /claims/claim-reasons
    API-->>UI: 200 [ motivos del catálogo ]
    Cliente->>UI: Rellena motivo, descripción y fotos por producto
    UI->>API: POST /claims (multipart/form-data)
    API-->>UI: 2xx { trackingNumber }
    UI-->>Cliente: Pantalla de éxito con el n.º de seguimiento
```

### 5.1 Paso 1 — Verificar el albarán

- **UI:** input de número de albarán; `Siguiente` deshabilitado hasta que el valor tenga contenido (con `.trim()`).
- **Llamada:** `GET /claims/delivery-notes/verify?deliveryNoteNumber=...` (`deliveryNoteNumber` ya recortado).
- **Éxito (`200`):** la respuesta trae `products[]` (`id` string, `name`, `reference`, `units`). El `id` debe ser único y estable dentro del albarán: el paso 2 lo usa para seleccionar y el paso 3 como sufijo de las fotos (`photos_<id>`).
- **Albarán inexistente:** `404` con `errorCode: DELIVERY_NOTE_NOT_FOUND` → la UI muestra la card roja «No encontramos ese albarán» con botones de teléfono y email de contacto. Es el **único** error que este paso distingue.
- **Cualquier otro error:** toast con el `errorCode` recibido. Editar el número limpia el error y reactiva `Siguiente`.
- **Albarán sin productos:** `products: []` es válido; la UI lo muestra vacío y el usuario no puede continuar.
- **Backend:** validar el formato del número antes de consultar y usar la **misma respuesta y mensaje** para «no existe» y «formato inválido» (anti-enumeración, ver [sección 11](#11-seguridad-y-anti-abuso)). Respetar el orden de `products` recibido en la respuesta.

### 5.2 Paso 2 — Seleccionar productos

- Solo de la respuesta del paso 1. Selección múltiple con checkbox; **mínimo 1 producto** para continuar (CTA «Continuar (N artículos)» con singular/plural).
- Todo ocurre en cliente: **nada se envía al backend en este paso**.
- Deseleccionar un producto descarta su borrador de incidencia (motivo, descripción y fotos).
- El enlace «Volver» regresa al paso 1 conservando lo escrito.

### 5.3 Paso 3 — Motivo, descripción y fotos

Al entrar en el paso 3 la UI carga **una sola vez** el catálogo con `GET /claims/claim-reasons` (array plano `{ id, incidentReason }`, sin wrapper; orden de presentación = orden recibido). Si la carga falla, muestra toast y el select queda vacío.

Por cada producto seleccionado se pinta una card con:

| Campo           | Obligatorio  | Reglas                                                                                                                     |
| --------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Motivo**      | Sí           | `id` del catálogo. El backend debe validar que pertenece al catálogo activo.                                               |
| **Descripción** | Sí           | No vacía (con `.trim()`). El botón de envío permanece deshabilitado hasta que **todas** las descripciones estén completas. |
| **Fotos**       | Según motivo | Solo se muestran y se envían en `damaged_or_defective` y `other_issue`; en el resto el motivo no exige ni admite fotos.    |

Reglas de fotos (aplicadas en cliente, a revalidar en backend):

| Regla                     | Valor                                                                          |
| ------------------------- | ------------------------------------------------------------------------------ |
| Tipos aceptados           | `image/*`                                                                      |
| Máximo por producto       | 3                                                                              |
| Tamaño máximo por fichero | 10 MB                                                                          |
| Obligatoriedad            | Mínimo 1 foto en `damaged_or_defective` y `other_issue`; en el resto no aplica |
| Cambio de motivo          | Si se cambia a un motivo sin foto, las fotos adjuntas se descartan             |
| Compresión en cliente     | No implementada (mejora futura)                                                |

### 5.4 Paso 4 — Envío y confirmación

- **Llamada:** `POST /claims` en `multipart/form-data` con:
  - `deliveryNoteNumber` (texto),
  - `items` (**string JSON**) con `[{ productId, incidentReasonId, description }]`,
  - `photos_<productId>` (fichero repetible) solo para motivos con foto.
- Nótese que el POST **no envía** `name`, `reference` ni `units` de los productos: el backend los recupera de su base de datos validando la pertenencia de cada `productId` al albarán.
- **Respuesta:** cualquier `2xx` (se recomienda `201`) con `{ trackingNumber }`. La UI muestra la pantalla «Incidencia registrada», el n.º de seguimiento y el mensaje de que el equipo contactará **en 24–48 h laborables**. «Volver al inicio» resetea el flujo completo.
- **Errores:** la UI muestra un toast con el `errorCode` recibido; si no llega ninguno en el POST, usa el fallback `CLAIM_SUBMIT_FAILED`. El frontend **no reintenta automáticamente** (ver idempotencia en la [sección 11](#11-seguridad-y-anti-abuso)). Detalle de códigos en la [sección 9](#9-errores-contrato-común-y-comportamiento-de-la-ui).

### 5.5 Qué debe materializar el backend tras el POST

Este es el nexo entre las dos mitades y hoy no existe en los mocks (semillas independientes). Al aceptar un `POST /claims` válido, el backend debe:

1. **Persistir la reclamación** con su `trackingNumber` único (y consultable), fecha y albarán de referencia.
2. **Resolver el albarán → cliente** (nombre comercial, razón social, CIF, email, teléfono) para poder servir el panel privado.
3. **Crear una incidencia por cada item**: producto (nombre y referencia desde su base de datos), cantidad afectada ([pregunta abierta nº 1](#13-preguntas-abiertas-y-decisiones-pendientes)), motivo, descripción, fotos y estado inicial `pending`.
4. **Guardar las fotos** y exponer en el detalle una `url` servible por el navegador, más el `filename` original y el `sizeBytes`.
5. **Dejar las incidencias visibles de inmediato** en el panel privado (el listado se ordena por `createdAt` descendente).
6. **Responder `2xx` con el `trackingNumber`** para la pantalla de éxito.

### 5.6 Qué NO ocurre después del envío (alcance actual)

- No hay página pública de seguimiento por `trackingNumber`.
- No hay email ni notificación automática al cliente (fuera de alcance).
- El frontend no guarda el `trackingNumber` ni el estado del flujo: refrescar lo pierde.
- El flujo público no muestra estados de la incidencia; toda la gestión posterior vive en el panel privado.

---

## 6. Flujo privado de incidencias (E2E)

Panel interno en `/incidents` (listado) y `/incidents/[id]` (detalle), tras sesión y rol admin/comercial.

```mermaid
sequenceDiagram
    actor Equipo as Admin / Comercial
    participant UI as Frontend (/incidents)
    participant API as Backend

    Equipo->>UI: Abre el listado
    UI->>API: GET /claims/incidents?page&limit&client&status (Bearer)
    API-->>UI: 200 { pagination, items }
    Equipo->>UI: Clic en una fila
    UI->>API: GET /claims/incidents/{id} (Bearer)
    API-->>UI: 200 IncidentDetail
    Equipo->>UI: Cambia el estado (solo admin)
    UI->>API: PUT /claims/incidents/{id}/status { status } (Bearer)
    API-->>UI: 200 IncidentDetail actualizado
```

### 6.1 Listado `/incidents`

Semántica del listado (detalle exacto en el contrato privado):

| Aspecto           | Comportamiento                                                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paginación        | `page` (def. 1), `limit` (def. 10). `total` cuenta las filas **filtradas**, no la página. Si `page` queda fuera de rango, `items: []`.              |
| Búsqueda `client` | Coincidencia **parcial** case-insensitive con `.trim()` sobre `String(idClient)`, `name` (nombre comercial), `businessName` (razón social) y `cif`. |
| Filtro `status`   | Igualdad exacta con uno de los 4 estados; «Todos» = parámetro ausente.                                                                              |
| Combinación       | Filtros combinables con **AND**. Cambiar cualquier filtro resetea a `page = 1` (debounce de 300 ms en cliente).                                     |
| Orden             | `createdAt` **descendente**.                                                                                                                        |
| Navegación        | Clic en cualquier fila (o el chevron) abre `/incidents/{id}`.                                                                                       |

Columnas de la tabla, en orden: **N.º de incidencia, ID Cliente, Nombre comercial, Razón social, CIF, Teléfono, Fecha de incidencia y Estado**. El teléfono es enlace `tel:` y se pinta `-` si llega `null`. El estado se muestra como tag con color por estado.

### 6.2 Detalle `/incidents/[id]`

- **Carga:** spinner mientras llega `GET /claims/incidents/{id}`. Si la incidencia no existe (`INCIDENT_NOT_FOUND`), toast de error y vuelta al listado.
- **Cabecera:** n.º de incidencia, título «Detalle de incidencia», subtítulo y tag de estado.
- **Card resumen (4 celdas):** n.º de incidencia, n.º de albarán, fecha de creación (formato largo, ej. «9 de octubre de 2026») y hora de registro (ej. «10:34 h»).
- **Producto afectado:** nombre, «Referencia: {reference}» y cantidad afectada (singular/plural: «1 unidad», «2 unidades»).
- **Información de la incidencia:** motivo con su etiqueta en español (`claims.reasons.*`), descripción respetando saltos de párrafo e «Imágenes adjuntas (N)» con miniatura, nombre de fichero y peso formateado en `es-ES` (ej. «1,8 MB»). Pulsar una imagen abre el modal «Imagen adjunta» con carrusel, contador «N de M», navegación con flechas y teclado (←, →, Escape).
- **Detalles del cliente:** identidad (avatar con iniciales, nombre comercial y razón social) y filas de ID Cliente, CIF, email (`mailto:`) y teléfono (`tel:`, o `-` si es `null`).
- **Estado de la incidencia:** estado actual siempre visible; solo el admin ve el select y «Guardar estado» (ver 6.3).

### 6.3 Cambio de estado

- **Solo admin.** El comercial ve la card en modo lectura.
- **Llamada:** `PUT /claims/incidents/{id}/status` con `{ "status": "<uno de los 4>" }`; devuelve el **detalle completo actualizado**, y la UI refresca el tag y muestra el toast «Estado actualizado».
- Es **idempotente**: fijar el estado actual responde `200` sin cambios.
- No hay historial de cambios ni notificación al cliente (fuera de alcance).
- Al volver al listado, la fila refleja el nuevo estado (con mocks, mutación en memoria; con backend real, persistencia).
- Errores: `400 INCIDENT_INVALID_STATUS` (estado ausente o inválido; el estado mostrado no cambia), `401`, `403`, `404 INCIDENT_NOT_FOUND`.

---

## 7. Ciclo de vida de una incidencia

```mermaid
stateDiagram-v2
    [*] --> pending : nace con el POST público
    pending --> in_progress : en revisión por el equipo
    in_progress --> rejected : desestimada
    in_progress --> closed : resuelta y cerrada
    note right of pending
        Cualquier transición entre los cuatro estados está permitida.
        No hay máquina de estados ni historial: el PUT es libre e idempotente.
    end note
```

| Código        | Etiqueta UI | Significado               | i18n                                    |
| ------------- | ----------- | ------------------------- | --------------------------------------- |
| `pending`     | Pendiente   | Estado inicial            | `claims.incidents.statuses.pending`     |
| `in_progress` | En trámite  | En revisión por el equipo | `claims.incidents.statuses.in_progress` |
| `rejected`    | Rechazada   | Incidencia desestimada    | `claims.incidents.statuses.rejected`    |
| `closed`      | Cerrada     | Resuelta y cerrada        | `claims.incidents.statuses.closed`      |

Matriz de transiciones (todas permitidas; la diagonal es el caso idempotente):

| Desde \ Hacia | `pending`   | `in_progress` | `rejected`  | `closed`    |
| ------------- | ----------- | ------------- | ----------- | ----------- |
| `pending`     | idempotente | ✓             | ✓           | ✓           |
| `in_progress` | ✓           | idempotente   | ✓           | ✓           |
| `rejected`    | ✓           | ✓             | idempotente | ✓           |
| `closed`      | ✓           | ✓             | ✓           | idempotente |

Reglas para backend:

1. Solo se aceptan los **4 códigos**; cualquier otro valor → `400 INCIDENT_INVALID_STATUS`.
2. No imponer reglas de transición (cualquier estado → cualquier estado) ni mantener historial, salvo decisión de producto en contra.
3. El `PUT` devuelve siempre el **detalle completo** actualizado, no solo el estado.
4. Los códigos son estables (inglés, snake_case); las etiquetas visibles son del frontend.

---

## 8. Trazabilidad y claves de enlace

| Clave                | Formato / tipo              | Lo emite                         | Uso                                                                                     |
| -------------------- | --------------------------- | -------------------------------- | --------------------------------------------------------------------------------------- |
| `deliveryNoteNumber` | string (ej. `2024-58321`)   | Albarán (ERP)                    | Nexo entre flujo público y panel privado; viaja en verify y en el POST.                 |
| `trackingNumber`     | `RMA-123456` en mock        | `POST /claims`                   | Justificante para el cliente; agrupa las N incidencias de una reclamación.              |
| `incidentNumber`     | `INC-2026-0048` en mock     | Backend (creación de incidencia) | Identificación visible de cada incidencia en el panel.                                  |
| `productId`          | string (unique por albarán) | `GET verify`                     | Selección en paso 2, clave de `items` y sufijo `photos_<productId>`.                    |
| `incidentReasonId`   | string (unique y estable)   | `GET claim-reasons`              | Motivo elegido por el cliente; viaja en cada item del POST.                             |
| `idClient`           | number                      | Base de datos de clientes        | Identificación del cliente en listado y detalle (no la antigua referencia `CLI-xxxxx`). |

Cadena de trazabilidad completa:

```
QR → deliveryNoteNumber → cliente + productos
POST /claims → reclamación (trackingNumber) → N incidencias (incidentNumber, pending)
incidencia = 1 producto reclamado (productId) + motivo + descripción + fotos
panel privado → consulta por incidentNumber/id, filtra por cliente y estado
```

Notas:

- El panel nunca muestra la reclamación como conjunto: lista y detalla incidencias individuales. La relación claim → incidencias es responsabilidad del backend.
- `productId` solo tiene sentido dentro del albarán; el detalle de la incidencia expone nombre y referencia del producto, no su id.

---

## 9. Errores: contrato común y comportamiento de la UI

Todo error (público y privado) debe seguir el contrato común definido en `app/modules/shared/infra/Error.ts`, con `Content-Type: application/json` y timestamp ISO 8601 UTC:

```ts
type ErrorResponse = {
  statusCode: number
  timestamp: string // ISO 8601 UTC
  path: string
  method: string // "GET" | "POST" | "PUT"
  message: string // legible para logs
  errorCode: string // clave estable que el frontend usa para i18n
}
```

**Regla de oro:** incluir siempre `errorCode` en errores de negocio. Si falta, la UI pinta un toast con texto vacío o cae a un fallback genérico.

### Flujo público

| HTTP        | `errorCode`                          | Cuándo                                                                                          | Comportamiento de la UI                                |
| ----------- | ------------------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `404`       | `DELIVERY_NOTE_NOT_FOUND`            | Albarán inexistente o inválido en el verify                                                     | Card roja con teléfono y email de contacto             |
| `500`       | `CLAIM_SUBMIT_FAILED`                | Fallback del POST cuando el error no trae `errorCode`                                           | Toast genérico «No hemos podido enviar tu reclamación» |
| `400`/`422` | `CLAIM_VALIDATION_ERROR` (a acordar) | `items` malformado, motivo inválido, descripción vacía, foto ausente, producto ajeno al albarán | Toast con el código                                    |
| `404`       | `DELIVERY_NOTE_NOT_FOUND`            | El albarán ya no existe al enviar                                                               | Toast con el código                                    |
| `413`       | `PHOTO_TOO_LARGE` (a acordar)        | Algún fichero supera el límite del servidor                                                     | Toast con el código                                    |
| `429`       | `RATE_LIMITED` (a acordar)           | Demasiados envíos                                                                               | Toast con el código                                    |
| `4xx`/`5xx` | Cualquier otro                       | No contemplado                                                                                  | Toast mostrando la propia clave                        |

### Panel privado

| HTTP  | `errorCode`               | Cuándo                                      | Comportamiento de la UI                                                |
| ----- | ------------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| `404` | `INCIDENT_NOT_FOUND`      | Detalle o PUT de una incidencia inexistente | Toast «No encontramos esa incidencia»; en el detalle vuelve al listado |
| `400` | `INCIDENT_INVALID_STATUS` | PUT con estado ausente o inválido           | Toast «El estado indicado no es válido»; el estado mostrado no cambia  |
| `401` | `UNAUTHORIZED`            | Sin token o sesión inválida/expirada        | Refresh del token; si falla, logout y redirección a `/login`           |
| `403` | `FORBIDDEN`               | Sesión válida, rol sin permiso              | Toast como error de negocio                                            |

### Traducción de códigos en el frontend

- Público: `claims.errors.<errorCode>` en `app/modules/claims/ui/claims.es.ts`.
- Privado: `claims.incidents.errors.<errorCode>`.
- Añadir una traducción por cada `errorCode` nuevo acordado es barato; mientras no exista, se pinta la clave tal cual.

---

## 10. Validaciones y responsabilidades

Las validaciones del frontend **no sustituyen** a las del backend: este debe revalidar todo. Ninguna regla de cliente es una garantía (cualquiera puede llamar a la API directamente).

| Regla                                          | Frontend (hoy) | Backend (debe)                                            |
| ---------------------------------------------- | -------------- | --------------------------------------------------------- |
| Albarán no vacío (`.trim()`)                   | Sí             | Validar formato; mismo error para inválido/inexistente    |
| Albarán existente                              | No puede       | Consultar en su base de datos → `DELIVERY_NOTE_NOT_FOUND` |
| Mínimo 1 producto seleccionado                 | Sí             | `items` con al menos 1 elemento                           |
| `items` como JSON string bien formado          | Construye      | Parsear y tolerar campos extra dentro de cada objeto      |
| `productId` pertenece al albarán               | No puede       | **Obligatorio** validar pertenencia                       |
| `incidentReasonId` en el catálogo activo       | Solo lista     | **Obligatorio** validar pertenencia                       |
| Descripción obligatoria y no vacía (`.trim()`) | Sí             | Validar no vacía por item                                 |
| Fotos: mín 1 en motivos que las exigen         | Sí             | Revalidar (motivo ↔ fotos)                                |
| Fotos: máx 3 por producto                      | Sí             | Revalidar; responder `413`/`422` con `errorCode`          |
| Fotos: máx 10 MB y `image/*`                   | Sí             | Revalidar tipo y tamaño                                   |
| Rate limiting / idempotencia                   | No             | Recomendado (ver sección 11)                              |

---

## 11. Seguridad y anti-abuso

**Endpoints públicos (`verify`, `claim-reasons`, `POST /claims`)**

- `verify` expone datos de albarán sin autenticación: aplicar **rate limiting por IP**, validar el formato antes de consultar y responder **siempre lo mismo** para «no existe» y «formato inválido» (anti-enumeración).
- `POST /claims`: limitar el tamaño del parser multipart. Una petición válida puede pesar **decenas de MB** (hasta 3 × 10 MB por producto). Responder `413` con `errorCode` si se excede.
- **Idempotencia recomendada:** `Idempotency-Key` o deduplicación por `deliveryNoteNumber + productId` con ventana temporal, para evitar reclamaciones duplicadas por doble clic o reintentos de red. El frontend no reintenta automáticamente hoy.
- El token de sesión (si el visitante la tuviera) es opcional: el backend lo ignora o lo acepta, nunca lo exige.

**Endpoints privados (`incidents`)**

- `Authorization: Bearer <accessToken>` obligatorio en los tres; `$api` lo inyecta automáticamente.
- Roles: lectura (`GET`) para `admin`/`commercial`; `PUT` de estado solo `admin`. Devolver `401 UNAUTHORIZED` / `403 FORBIDDEN` con el contrato común.

**Transversal**

- **CORS:** permitir el origen del frontend y los métodos `GET, POST, PUT`; cabeceras `Content-Type, Authorization, Accept`. `multipart/form-data` con `Authorization` dispara preflight `OPTIONS`.
- **Charset UTF-8** (descripciones y nombres de fichero con acentos).
- **Respuestas JSON** también en errores.
- **Timestamps ISO 8601 UTC.**

---

## 12. Mock vs. realidad

El frontend funciona hoy con mocks (`public.useClaimMocks = true`). Qué debe sustituir el backend:

| Aspecto                        | Hoy (mock)                                                                        | Con backend real                                            |
| ------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Verificar albarán              | Cualquier número que no empiece por `0` es válido y devuelve 4 productos fijos    | Consulta real; `404` si no existe                           |
| Catálogo de motivos            | Constante en `claimMock.ts`                                                       | Catálogo activo en base de datos, con `id` estables         |
| `POST /claims`                 | Devuelve `RMA-######` aleatorio sin persistir                                     | Persiste reclamación + incidencias y devuelve tracking real |
| Nexo público → privado         | **No existe**: la semilla del panel es independiente                              | El POST crea las incidencias que aparecerán en el panel     |
| Cliente de la incidencia       | Fijo en la semilla del mock                                                       | Derivado del albarán / tabla de clientes                    |
| `affectedUnits`                | Valor fijo por fila de la semilla                                                 | Regla a decidir (pregunta abierta nº 1)                     |
| Cambio de estado               | Mutación en memoria (se pierde al recargar)                                       | Persistencia real                                           |
| Errores reproducibles en local | `/incidents/999` → `INCIDENT_NOT_FOUND`; PUT inválido → `INCIDENT_INVALID_STATUS` | Respuestas reales `400`/`401`/`403`/`404`                   |
| Retardos                       | ~600 ms simulados                                                                 | Latencia real                                               |

Referencia de semilla detallada (14 incidencias, 5 clientes, detalle y fotos): contrato privado, sección «Semilla del mock».

---

## 13. Preguntas abiertas y decisiones pendientes

1. **Unidades afectadas (`affectedUnits`) — decisión necesaria.** El `POST /claims` público **no envía unidades**; el detalle de la incidencia las muestra. Opciones: (a) tomar las unidades servidas del albarán, (b) añadir un campo de unidades al item del POST, (c) otro criterio. El mock usa un valor fijo por incidencia. Es el gap funcional más importante del detalle.
2. **Entidad «reclamación» y materialización en servidor — decisión necesaria.** El flujo público solo devuelve `trackingNumber`, pero el backend debe modelar la reclamación para agrupar las N incidencias (p. ej. `claim` + `claim_items` + `incidents`). Confirmar el modelo y la creación **síncrona** en el POST, para que la incidencia esté disponible de inmediato en el panel.
3. **Asociación albarán → cliente — decisión necesaria.** El POST es anónimo: el backend resuelve el cliente desde el albarán. Definir el comportamiento si el albarán no tiene cliente asociado y si el teléfono puede ser `null` (el contrato ya lo admite).
4. **Numeraciones y formatos.** Confirmar formato, longitud y unicidad de `trackingNumber` (`RMA-123456` en el mock) y de `incidentNumber` (`INC-2026-0048` en el mock). ¿Debe el `trackingNumber` ser consultable públicamente en el futuro? (hoy fuera de alcance).
5. **Fotos: almacenamiento y servido.** Definir dónde se guardan, cómo se genera la `url` navegable que devuelve el detalle y la conservación de `filename` original y `sizeBytes`. Confirmar límites (3 por producto, 10 MB por fichero) y la respuesta `413`.
6. **Idempotencia y duplicados.** Acordar `Idempotency-Key` o deduplicación por `deliveryNoteNumber + productId`; el doble clic o un reintento de red puede duplicar incidencias.
7. **Catálogo de motivos: gestión y foto obligatoria.** Hoy la regla de foto (`damaged_or_defective` y `other_issue`) es fija en frontend (`claimReasonRequiresPhotos`). Se puede exponer en el catálogo (p. ej. `requiresPhoto`, que el frontend tolera como campo extra) manteniendo los `id` estables. Definir además quién crea/edita motivos.
8. **Estados: confirmar «sin máquina de estados».** Cualquier transición, idempotente y sin historial. Confirmar que negocio lo acepta y si una futura notificación al cliente al pasar a `rejected`/`closed` entra en alcance (hoy no).
9. **Zona horaria y fechas.** ISO 8601 UTC en todas las respuestas; el listado ordena por `createdAt` desc. Desde SPEC 04 no hay filtros de fecha en el listado.
10. **Protección del paso 1.** El token de sesión para `verify` quedó descartado por ahora; mitigar con rate limiting y anti-enumeración.

---

## 14. Anexos

### A. Catálogo de motivos

Código estable (`incidentReason`), etiqueta visible (i18n `claims.reasons.*`) y exigencia de foto:

| `incidentReason`          | Etiqueta UI (es)                    | ¿Exige foto? | i18n clave                               |
| ------------------------- | ----------------------------------- | ------------ | ---------------------------------------- |
| `damaged_or_defective`    | Producto en mal estado o defectuoso | Sí (mín. 1)  | `claims.reasons.damaged_or_defective`    |
| `incorrect_price`         | Precio erróneo                      | No           | `claims.reasons.incorrect_price`         |
| `incorrect_quantity`      | Cantidad o peso erróneo             | No           | `claims.reasons.incorrect_quantity`      |
| `not_what_i_ordered`      | No es lo que había pedido           | No           | `claims.reasons.not_what_i_ordered`      |
| `product_has_not_arrived` | El producto no ha llegado           | No           | `claims.reasons.product_has_not_arrived` |
| `other_issue`             | Otra incidencia                     | Sí (mín. 1)  | `claims.reasons.other_issue`             |

Los códigos **no se renombran**; para cambiar una etiqueta basta el frontend. Un motivo nuevo requiere coordinar su etiqueta i18n y si exige foto.

### B. Estados y etiquetas

Ver tabla de la [sección 7](#7-ciclo-de-vida-de-una-incidencia). Los códigos son contrato; las etiquetas son solo presentación.

### C. Ejemplo E2E ilustrativo

Ejemplo con datos de la semilla (los valores reales los decide el backend):

1. El cliente abre `/claims` y verifica el albarán `2026-58321` (en la semilla de incidencias pertenece a Sabor Andaluz, `idClient` 552).
2. Selecciona dos productos: «Aceite de oliva virgen extra 1 L» (dañado, con 1 foto) y «Queso manchego curado 3 kg» (cantidad errónea, sin foto).
3. Envía el POST (campos principales):

```
deliveryNoteNumber: 2026-58321
items: [
  { "productId": "1", "incidentReasonId": "1", "description": "El envase llegó roto y perdió producto" },
  { "productId": "3", "incidentReasonId": "3", "description": "Faltan 2 unidades de las servidas" }
]
photos_1: rotura.jpg
```

4. Respuesta `201`: `{ "trackingNumber": "RMA-123456" }` → pantalla de éxito.
5. Efecto esperado: 1 reclamación + **2 incidencias `pending`** (una con foto, otra sin), visibles en `/incidents` para el cliente Sabor Andaluz, y gestionables después desde el detalle.

### D. Ficheros fuente y specs

Ficheros del frontend que definen el comportamiento descrito:

| Fichero                                                    | Contenido                                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `app/modules/claims/infra/claimRepository.ts`              | Adaptador HTTP/mock del flujo público                                                             |
| `app/modules/claims/infra/incidentRepository.ts`           | Adaptador HTTP/mock del panel privado                                                             |
| `app/modules/claims/infra/claimsApiPaths.ts`               | Rutas de los 6 endpoints                                                                          |
| `app/modules/claims/infra/dto/`                            | DTOs (`DeliveryNoteDto`, `ClaimReasonDto`, `ClaimReceiptDto`, `IncidentDto`, `IncidentDetailDto`) |
| `app/modules/claims/infra/mock/claimMock.ts`               | Mock público (verify, catálogo y POST)                                                            |
| `app/modules/claims/infra/mock/incidentMock.ts`            | Mock privado (semilla, filtros, paginación, PUT en memoria)                                       |
| `app/modules/claims/ui/composables/useClaimFlow.ts`        | Pasos, validaciones y errores del flujo público                                                   |
| `app/modules/claims/ui/composables/useIncidents.ts`        | Listado: filtros con debounce, paginación y errores                                               |
| `app/modules/claims/ui/composables/useIncidentDetail.ts`   | Detalle: carga, cambio de estado y `canUpdateStatus`                                              |
| `app/modules/claims/ui/claims.es.ts`                       | i18n: motivos, estados, errores y textos                                                          |
| `app/modules/shared/infra/Error.ts`                        | Contrato común de error                                                                           |
| `app/middleware/auth.global.ts` y `app/middleware/role.ts` | Protección de rutas (sesión y rol)                                                                |
| `app/plugins/api.ts`                                       | Bearer, refresh de token y logout ante `401`                                                      |

Mapa specs → secciones de este documento:

| Spec                                            | Aporta                                      | Secciones   |
| ----------------------------------------------- | ------------------------------------------- | ----------- |
| `specs/01-reclamaciones-publicas.md`            | Flujo público completo                      | 2, 5        |
| `specs/02-incidencias-endpoints-y-listado.md`   | Contrato de incidencias y listado           | 6.1, 7, 9   |
| `specs/03-detalle-incidencia.md`                | Detalle y cambio de estado                  | 6.2, 6.3, 7 |
| `specs/04-listado-incidencias-datos-cliente.md` | Datos de cliente y separación de documentos | 6.1, 6.2, 8 |
