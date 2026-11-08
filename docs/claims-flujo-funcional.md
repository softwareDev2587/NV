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

> Estado actual: el flujo público usa el **backend real por defecto** (`public.useClaimMocks = false`); los mocks son opcionales (`NUXT_PUBLIC_USE_CLAIM_MOCKS=true`). Este documento describe el **sistema objetivo**, no el mock (el detalle de qué cambia está en la [sección 12](#12-mock-vs-realidad)).

**Resumen en una frase:** un cliente anónimo reclama uno o varios productos de un albarán desde `/claims`; al enviar se registra una reclamación que genera **una incidencia por producto** en estado `pending`; el equipo interno (admin/comercial) las consulta en `/incidents` y solo el admin cambia su estado.

---

## 1. Propósito y cómo leer este documento

- **Audiencia:** equipo de backend (implementación de los 6 endpoints), y como referencia para producto/QA.
- **Qué es:** la historia funcional completa — actores, pasos, qué persiste el sistema, reglas, ciclo de vida y puntos que requieren decisión.
- **Qué no es:** no sustituye a los contratos. Los payloads, query params, tipos TypeScript, ejemplos `curl` y códigos HTTP viven en los dos documentos de contrato.
- **Orden de lectura recomendado:** este documento → contrato público → contrato privado.
- **Base:** specs `01-reclamaciones-publicas.md`, `02-incidencias-endpoints-y-listado.md`, `03-detalle-incidencia.md` y `04-listado-incidencias-datos-cliente.md` y `10-reclamaciones-publicas-contrato-backend.md`, más los ajustes de interfaz de `15-pulido-ux-critique.md` y `17-ajustes-ux-tablas-filtros-dashboard.md`, contrastadas con la implementación actual del frontend para que los flujos aquí descritos coincidan con lo que la UI espera de verdad.

---

## 2. Glosario de dominio

| Término                                   | Definición                                                                                                                                                                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Albarán** (delivery note)               | Documento de entrega identificado por **serie + número** (ej. `PS26` / `3074`) que contiene los productos servidos y sus unidades (con decimales). El cliente lo recibe con un QR que abre el flujo público.                              |
| **Reclamación** (claim)                   | Registro enviado por el cliente desde el flujo público. Agrupa los productos reclamados de un mismo albarán y se identifica con un `trackingNumber`.                                                                                      |
| **Incidencia** (incident)                 | Unidad de gestión interna: **un producto reclamado**. Una reclamación con N productos genera N incidencias independientes, cada una con su propio estado y su propio `incidentNumber`.                                                    |
| **Producto afectado**                     | Producto del albarán sobre el que se reclama. En el panel se muestra con nombre, referencia y cantidad afectada.                                                                                                                          |
| **Motivo** (`incidentReason`)             | Causa de la incidencia, elegida de un catálogo de códigos estables en inglés (ej. `damaged_or_defective`). Dos de los motivos exigen fotos (ver [anexo A](#a-catálogo-de-motivos)).                                                       |
| **Catálogo de motivos** (`claim-reasons`) | Lista cerrada de motivos que el flujo público carga en el paso 3. Los `id` deben ser únicos y estables: el POST envía `incidentReasonId`. Las etiquetas visibles las pone el frontend (i18n).                                             |
| **Unidades afectadas** (`affectedUnits`)  | Cantidad que el cliente indica por producto en el POST: número mayor que 0, como máximo `units` de la línea y con decimales.                                                                                                              |
| **Fotos adjuntas**                        | Imágenes (JPEG, PNG, WEBP, HEIC/HEIF) que el cliente adjunta a una incidencia. Máx. 3 por producto, 20 por reclamación, 10 MB por fichero y 100 MB en total; solo en motivos que las exigen.                                              |
| **`Idempotency-Key`**                     | UUID que el frontend envía en el POST para que un reintento manual no duplique la reclamación.                                                                                                                                            |
| **`trackingNumber`**                      | Justificante de la reclamación que se muestra al cliente en la pantalla de éxito. Formato `RMA-` + al menos 6 dígitos.                                                                                                                    |
| **`incidentNumber`**                      | Número visible de la incidencia en el panel privado. En el mock `INC-2026-0048` (formato a confirmar).                                                                                                                                    |
| **Comentario interno**                    | Anotación libre (1–1000 caracteres) que un admin deja en una incidencia, p. ej. «Ya está tramitada la devolución». Lleva autor (el usuario de sesión), fecha y, si se editó, `updatedAt`. Solo la ve el equipo interno; el cliente nunca. |
| **Cliente**                               | Empresa receptora del pedido, con `idClient` (numérico, el mismo que usa la tabla de clientes), nombre comercial, razón social, CIF, email y teléfono. El flujo público es anónimo: el cliente se **deriva del albarán**.                 |

---

## 3. Actores, canales y roles

| Actor                           | Canal                            | Descripción                                                                                                                               |
| ------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Cliente / visitante anónimo** | QR del albarán → `/claims`       | No necesita sesión. Si tuviera sesión activa, el token viaja en la petición, pero el backend **no debe exigirlo** ni rechazarlo.          |
| **Admin**                       | `/incidents` y `/incidents/[id]` | Consulta incidencias y es el **único rol** que puede cambiar el estado y escribir comentarios internos (editar o borrar, solo los suyos). |
| **Comercial** (`commercial`)    | `/incidents` y `/incidents/[id]` | Consulta listado y detalle en modo lectura; no ve los controles de estado y lee los comentarios sin formulario ni acciones.               |
| **Backend**                     | API de los endpoints             | Registra la reclamación, crea las incidencias, las sirve al panel y persiste los cambios de estado y los comentarios.                     |

| Ruta / operación  | Sesión | Roles                 | Protección en frontend            | Protección en backend       |
| ----------------- | ------ | --------------------- | --------------------------------- | --------------------------- |
| `/claims`         | No     | Cualquiera            | Ruta pública (`publicRoutes`)     | Endpoints públicos sin auth |
| `/incidents`      | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role` | Bearer + rol → `401`/`403`  |
| `/incidents/[id]` | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role` | Bearer + rol → `401`/`403`  |

Los roles `coordinator` y `read_only` reciben `403` en el panel; el middleware de rol del frontend ya limita las rutas a `admin` y `commercial` (ocultar el menú a esos roles queda fuera de alcance).
| `PUT /claims/incidents/{id}/status` | Sí | `admin` | `canUpdateStatus` oculta los controles al comercial | Bearer + rol `admin` → `403` si no lo es |
| `POST /claims/incidents/{id}/comments` | Sí | `admin` | `canComment` oculta el formulario al comercial | Bearer + rol `admin` → `403` si no lo es |
| `PUT` / `DELETE /claims/incidents/{id}/comments/{commentId}` | Sí | `admin`, solo el autor | Las acciones solo aparecen si `author.id` es el usuario de sesión | Bearer + rol `admin` y autoría → `403` si no se cumple |

Comportamiento de seguridad que ya asume el frontend:

- **Sin sesión** en rutas privadas → redirección a `/login` (middleware global).
- **Con sesión pero rol no permitido** → redirección a `/` (middleware de rol).
- **`401` en cualquier llamada privada** → `app/plugins/api.ts` intenta refrescar el token; si el refresco falla, cierra la sesión y redirige a `/login`.
- **`403`** (`error.nyv.common.forbidden`) → toast «No tienes permisos para realizar esta acción.»; el backend reserva `403` para rol insuficiente.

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
3. El `POST` público **no envía datos del cliente** (solo serie y número de albarán, productos, motivos, unidades afectadas, descripciones y fotos): el backend deriva el cliente del albarán.
4. La incidencia es la unidad que ve el panel privado; **hoy no existe un endpoint que exponga la reclamación completa** (solo se devuelve `trackingNumber` al cliente). La entidad «reclamación» es interna del backend.
5. El **catálogo de motivos es global** (no depende del albarán), con códigos estables; las etiquetas visibles son responsabilidad del frontend (i18n `claims.reasons.*`).
6. Las **fotos pertenecen a una incidencia** y el detalle las sirve con `url`, `filename` y `sizeBytes`.

---

## 5. Flujo público de reclamaciones (E2E)

Ruta única `/claims` (layout `claim`, `robots: noindex`, con el mismo interruptor de tema claro/oscuro que el dashboard), sin sesión, con 4 pasos y **estado en memoria**: si el usuario refresca, el flujo se pierde y vuelve al paso 1. El QR solo abre la URL; su lectura/prerrelleno no está implementado en el frontend.

```mermaid
sequenceDiagram
    actor Cliente
    participant UI as Frontend (/claims)
    participant API as Backend

    Cliente->>UI: Escanea el QR y abre /claims
    UI->>API: GET /claims/delivery-notes/verify?deliveryNoteSeries=...&deliveryNoteNumber=...
    API-->>UI: 200 { series, number, products[] } o 404 DELIVERY_NOTE_NOT_FOUND
    Cliente->>UI: Selecciona productos (mínimo 1)
    UI->>API: GET /claims/claim-reasons
    API-->>UI: 200 [ motivos del catálogo ]
    Cliente->>UI: Rellena motivo, unidades afectadas, descripción y fotos por producto
    UI->>API: POST /claims (multipart/form-data + Idempotency-Key)
    API-->>UI: 2xx { trackingNumber }
    UI-->>Cliente: Pantalla de éxito con el n.º de seguimiento
```

### 5.1 Paso 1 — Verificar el albarán

- **UI:** dos inputs, «Serie \*» y «Número \*». La serie se pasa a **mayúsculas mientras se escribe**. Bajo los campos, un desplegable «¿Qué son la serie y el número?» explica el formato (la serie combina letras y cifras; el número solo dígitos). `Siguiente` se habilita solo si la serie (con `.trim()`) tiene contenido y el número (con `.trim()`) cumple `/^\d+$/`.
- **Llamada:** `GET /claims/delivery-notes/verify?deliveryNoteSeries=...&deliveryNoteNumber=...` (ambos recortados).
- **Éxito (`200`):** la respuesta trae la serie y el número **normalizados** (el número, sin ceros a la izquierda) y `products[]` (`id` UUID, `name`, `reference`, `units` con decimales). Los nombres pueden traer espacios al final; el frontend los recorta.
- **Albarán inexistente:** `404 DELIVERY_NOTE_NOT_FOUND` → card roja «No encontramos ningún albarán con esa serie y número» con teléfono y email. Es el **único** error con tratamiento propio. Editar la serie o el número la limpia.
- **`429 RATE_LIMITED`:** toast con los segundos de `Retry-After` (60 por defecto).
- **Cualquier otro error:** toast con `claims.errors.<errorCode>` o, si no hay traducción, el propio código.
- **Albarán sin productos:** `products: []` es válido; el paso 2 muestra «Este albarán no tiene productos que se puedan reclamar.» y no permite continuar.
- **Backend:** validar el formato antes de consultar y usar la **misma respuesta** para «no existe» y «formato inválido» (ver [sección 11](#11-seguridad-y-anti-abuso)). El verify devuelve **todas las líneas**, aunque ya se hayan reclamado antes.

### 5.2 Paso 2 — Seleccionar productos

- Solo de la respuesta del paso 1. Subtítulo «Albarán {serie} / {número}» con los valores normalizados. Unidades en formato `es-ES` con decimales (ej. `2,5 uds`). Selección múltiple con checkbox; de **1 a 100 productos** para continuar (CTA «Continuar (N artículos)» con singular/plural).
- Todo ocurre en cliente: **nada se envía al backend en este paso**.
- Deseleccionar un producto descarta su borrador de incidencia (motivo, descripción y fotos).
- El enlace «Volver» regresa al paso 1 conservando lo escrito.

### 5.3 Paso 3 — Motivo, unidades, descripción y fotos

Al entrar en el paso 3 la UI carga **una sola vez** el catálogo con `GET /claims/claim-reasons` (array plano `{ id, incidentReason }`, `id` UUID; orden de presentación = orden recibido). Si la carga falla, muestra toast y el select queda vacío.

Por cada producto seleccionado se pinta una card con:

| Campo                  | Obligatorio  | Reglas                                                                                                                                          |
| ---------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Motivo**             | Sí           | `id` del catálogo. El backend debe validar que pertenece al catálogo activo.                                                                    |
| **Unidades afectadas** | Sí           | Vacío por defecto (sin precarga). Mayor que 0 y como máximo `units`, con decimales. Con un valor inválido se marca en línea.                    |
| **Descripción**        | Sí           | Entre 1 y 2000 caracteres tras `.trim()`, con contador `{n}/2000`. El envío permanece deshabilitado hasta que **todas** las cards sean válidas. |
| **Fotos**              | Según motivo | Solo se muestran y se envían en `damaged_or_defective` y `other_issue`; en el resto el motivo no exige ni admite fotos.                         |

Reglas de fotos (aplicadas en cliente en este orden, a revalidar en backend; cada regla tiene su toast y no se añade ninguna foto del lote que falla):

| Regla                     | Valor                                                                          |
| ------------------------- | ------------------------------------------------------------------------------ |
| Tipos aceptados           | JPEG, PNG, WEBP y HEIC/HEIF (por `file.type` o extensión `.heic`/`.heif`)      |
| Tamaño máximo por fichero | 10 MB                                                                          |
| Máximo por producto       | 3                                                                              |
| Máximo por reclamación    | 20                                                                             |
| Tamaño total              | 100 MB                                                                         |
| Obligatoriedad            | Mínimo 1 foto en `damaged_or_defective` y `other_issue`; en el resto no aplica |
| Cambio de motivo          | Si se cambia a un motivo sin foto, las fotos adjuntas se descartan             |
| Miniatura HEIC            | Fuera de Safari no carga: se muestra un recuadro con el nombre del fichero     |
| Compresión / conversión   | No implementadas (mejora futura)                                               |

### 5.4 Paso 4 — Envío y confirmación

- **Llamada:** `POST /claims` en `multipart/form-data` (sin `Content-Type` manual) y cabecera `Idempotency-Key`, con:
  - `deliveryNoteSeries` y `deliveryNoteNumber` (texto, los **normalizados del verify**),
  - `items` (**string JSON**) con `[{ productId, incidentReasonId, affectedUnits, description }]` (`affectedUnits` numérico),
  - `photos_<productId>` (fichero repetible, con su nombre original) solo para motivos con foto.
- El POST **no envía** `name`, `reference` ni `units`: el backend los recupera de su base de datos validando la pertenencia de cada `productId` al albarán.
- **Idempotencia:** la clave se genera al pulsar `Enviar` si no hay una vigente. Los reintentos manuales (tras un 500 o un error de red) **reutilizan la misma clave**. Se descarta si cambia cualquier dato, tras un `201` y si el 422 trae `errors["Idempotency-Key"]`. `Enviar` queda deshabilitado con `loading` mientras la petición está en curso.
- **Respuesta:** cualquier `2xx` (se recomienda `201`) con `{ trackingNumber }`. La UI muestra «Incidencia registrada», el n.º de seguimiento y que el equipo contactará **en 24–48 h laborables**. «Volver al inicio» resetea el flujo.
- **Errores:** `422 CLAIM_VALIDATION_ERROR` → toast «Revisa los campos marcados» + error bajo el campo exacto de cada producto, a partir de las claves de `errors` (no se usa el `message`). `413`, `404`, `429` y `500` → toast con su texto; un error de red usa `CLAIM_SUBMIT_FAILED`. El frontend **no reintenta automáticamente**. Detalle en la [sección 9](#9-errores-contrato-común-y-comportamiento-de-la-ui).

### 5.5 Qué debe materializar el backend tras el POST

Este es el nexo entre las dos mitades y hoy no existe en los mocks (semillas independientes). Al aceptar un `POST /claims` válido, el backend debe:

1. **Persistir la reclamación** con su `trackingNumber` único (y consultable), fecha y albarán de referencia.
2. **Resolver el albarán → cliente** (nombre comercial, razón social, CIF, email, teléfono) para poder servir el panel privado.
3. **Crear una incidencia por cada item**: producto (nombre y referencia desde su base de datos), cantidad afectada (`affectedUnits`, enviada por el cliente), motivo, descripción, fotos y estado inicial `pending`.
4. **Guardar las fotos** y exponer en el detalle una `url` servible por el navegador, más el `filename` original y el `sizeBytes`.
5. **Dejar las incidencias visibles de inmediato** en el panel privado (el listado se ordena por `createdAt` descendente).
6. **Responder `2xx` con el `trackingNumber`** para la pantalla de éxito, y devolver el mismo resultado ante un reintento con la misma `Idempotency-Key`.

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

| Aspecto           | Comportamiento                                                                                                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paginación        | `page` (def. 1), `limit` (def. 10, de 1 a 100; fuera de rango → `400 error.nyv.common.bad_request`). `total` cuenta las filas **filtradas**. Si `page` queda fuera de rango, `items: []`. |
| Búsqueda `client` | Coincidencia **parcial** case-insensitive con `.trim()` sobre `String(idClient)`, `name` (nombre comercial), `businessName` (razón social) y `cif`; `%` y `_` se buscan de forma literal. |
| Filtro `status`   | Igualdad exacta con uno de los 4 estados; «Todos» = parámetro ausente.                                                                                                                    |
| Combinación       | Filtros combinables con **AND**. Cambiar cualquier filtro resetea a `page = 1` (debounce de 300 ms en cliente).                                                                           |
| Orden             | `createdAt` **descendente**.                                                                                                                                                              |
| Navegación        | Clic en cualquier fila abre `/incidents/{id}`. El N.º de incidencia es además un enlace real (nueva pestaña, teclado); el clic sobre él no dispara la navegación de la fila.              |

Columnas de la tabla, en orden: **N.º de incidencia, Cliente, Teléfono, Fecha de incidencia y Estado**. La columna Cliente muestra el nombre comercial (avatar incluido) y debajo, atenuados, el ID de cliente, la razón social y el CIF; si falta el nombre comercial usa la razón social y, si tampoco hay, `-`. El teléfono es enlace `tel:` (o `-` si es `null`). El estado se muestra como tag con color por estado y las filas **pendientes** llevan un fondo de aviso suave para distinguirlas de un vistazo. El filtro **«Solo pendientes»** es un atajo del filtro `status`: lo activa o lo devuelve a «Todos». El pie de la tabla muestra siempre el tramo y el total de registros («11 - 20 de **N** registros»); con más de 10 registros aparece el selector de registros por página (10, 25, 50 o 100) y, si hay más de una página, el paginador y el campo «Ir a [n] página». Al final de los filtros hay un botón **«Limpiar filtros»** con el número de filtros aplicados (cliente y estado; «Solo pendientes» cuenta como estado), desactivado si no hay ninguno. El listado no devuelve albarán, producto ni motivo (solo están en el detalle) y no admite orden; añadirlos exige ampliar el contrato con backend.

### 6.2 Detalle `/incidents/[id]`

- **Carga:** spinner mientras llega `GET /claims/incidents/{id}`. Si la incidencia no existe (`INCIDENT_NOT_FOUND`), toast «La incidencia no existe o ha sido eliminada.» y vuelta al listado.
- **Cabecera:** n.º de incidencia como título, tag de estado y una línea con el albarán («Albarán PS26 / 3074») y la fecha y hora de registro («9 de octubre de 2026, 10:34 h») seguidas de la antigüedad («hace 3 días»).
- **Columna principal**, en este orden:
  - **Motivo de la reclamación:** motivo con su etiqueta en español (`claims.reasons.*`) y descripción del cliente respetando los saltos de línea (como texto, sin interpretar HTML). Sin descripción: «El cliente no ha añadido descripción.».
  - **Producto afectado:** nombre, «Referencia: {reference}» y cantidad afectada, formateada en `es-ES` y con singular solo si vale exactamente `1` («1 unidad», «0,5 unidades», «2,5 unidades»). Nombre y referencia llegan sin los espacios finales del ERP.
  - **Imágenes adjuntas (N)** (solo si hay): rejilla de miniaturas cuadradas con nombre de fichero y peso formateado en `es-ES` (ej. «1,8 MB»). Pulsar una miniatura abre el modal «Imagen adjunta» con carrusel, contador «N de M», navegación con flechas y teclado (←, →, Escape). Las fotos son URL públicas de S3; si una no carga (p. ej. HEIC fuera de Safari), la miniatura y el modal muestran el recuadro «Vista previa no disponible» con un enlace «Descargar».
  - **Comentarios (N):** a todo el ancho de la columna; ver 6.4.
- **Columna lateral** (en escritorio queda fija al hacer scroll; en móvil va después de la columna principal):
  - **Estado de la incidencia:** estado actual siempre visible; solo el admin ve el select y el botón, que está deshabilitado y atenuado («Sin cambios») mientras no se elija un estado distinto y pasa a primario («Guardar estado») cuando hay cambio (ver 6.3).
  - **Detalles del cliente:** nombre comercial y razón social, filas de ID Cliente y CIF (los nulos se pintan como `-`) y contacto accionable: un `mailto:` por cada dirección del email (separadas por `;`) y el teléfono (`tel:`), cada uno con botón para copiar al portapapeles («Copiado»). Sin contacto: `-`.

### 6.3 Cambio de estado

- **Solo admin.** El comercial ve la card en modo lectura.
- **Llamada:** `PUT /claims/incidents/{id}/status` con `{ "status": "<uno de los 4>" }`; devuelve el **detalle completo actualizado**, y la UI refresca el tag y muestra el toast «Estado actualizado».
- Es **idempotente**: fijar el estado actual responde `200` sin cambios.
- No hay historial de cambios ni notificación al cliente (fuera de alcance).
- Al volver al listado, la fila refleja el nuevo estado (con mocks, mutación en memoria; con backend real, persistencia).
- Errores: `400 INCIDENT_INVALID_STATUS` (estado ausente o inválido; el estado mostrado no cambia), `401`, `403`, `404 INCIDENT_NOT_FOUND`.
- La respuesta incluye `comments`, de modo que la lista de comentarios no desaparece al cambiar el estado.

### 6.4 Comentarios internos

- **Lectura:** el detalle trae `comments[]`, de más reciente a más antiguo (orden de backend). Cada comentario muestra autor, fecha y hora, el texto con saltos de línea (como texto, sin interpretar HTML) y la etiqueta «editado» si `updatedAt` no es `null`. Sin comentarios: «Todavía no hay comentarios.».
- **Crear (solo admin):** formulario sobre la lista, con contador `n/1000`. El texto se recorta y debe tener de 1 a 1000 caracteres (validación con `zod` en cliente y `400 INCIDENT_COMMENT_INVALID` en backend). `POST /claims/incidents/{id}/comments` con `{ "text": "..." }`; toast «Comentario añadido». El autor lo fija backend desde el token.
- **Editar y borrar (solo el autor):** «Editar» (edición en línea con «Guardar» y «Cancelar») y «Eliminar» (con modal de confirmación) aparecen solo en los comentarios donde `author.id` es el usuario de sesión. `PUT` y `DELETE /claims/incidents/{id}/comments/{commentId}`. Toasts «Comentario actualizado» y «Comentario eliminado».
- **Respuesta de las tres mutaciones:** el detalle completo actualizado; la UI lo sustituye entero.
- **Comercial:** ve la lista, sin formulario ni acciones.
- **Errores:** `400 INCIDENT_COMMENT_INVALID`, `401`, `403` (rol o no autor), `404 INCIDENT_NOT_FOUND` y `404 INCIDENT_COMMENT_NOT_FOUND`. En cualquier error la lista no cambia.
- No hay historial de ediciones, adjuntos, menciones ni notificaciones (fuera de alcance, SPEC 12).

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

| Clave                                       | Formato / tipo                | Lo emite                         | Uso                                                                                                     |
| ------------------------------------------- | ----------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `deliveryNoteSeries` + `deliveryNoteNumber` | strings (ej. `PS26` / `3074`) | Albarán (ERP)                    | Nexo entre flujo público y panel privado; viajan en verify (normalizados en la respuesta) y en el POST. |
| `trackingNumber`                            | `RMA-` + ≥ 6 dígitos          | `POST /claims`                   | Justificante para el cliente; agrupa las N incidencias de una reclamación.                              |
| `incidentNumber`                            | `INC-2026-0048` en mock       | Backend (creación de incidencia) | Identificación visible de cada incidencia en el panel.                                                  |
| `productId`                                 | UUID (único por albarán)      | `GET verify`                     | Selección en paso 2, clave de `items` y sufijo `photos_<productId>`.                                    |
| `incidentReasonId`                          | UUID (único y estable)        | `GET claim-reasons`              | Motivo elegido por el cliente; viaja en cada item del POST.                                             |
| `idClient`                                  | number                        | Base de datos de clientes        | Identificación del cliente en listado y detalle (no la antigua referencia `CLI-xxxxx`).                 |

Cadena de trazabilidad completa:

```
QR → serie + número → cliente + productos
POST /claims → reclamación (trackingNumber) → N incidencias (incidentNumber, pending)
incidencia = 1 producto reclamado (productId) + motivo + unidades afectadas + descripción + fotos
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
  message: string | string[] // técnico, en inglés; la UI no lo muestra
  errorCode: string // clave estable que el frontend usa para i18n
  errors?: Record<string, string[]> // solo en 422: errores por campo
}
```

**Regla de oro:** incluir siempre `errorCode` en errores de negocio. Si falta, la UI pinta un toast con texto vacío o cae a un fallback genérico.

### Flujo público

| HTTP        | `errorCode`               | Cuándo                                                                             | Comportamiento de la UI                                                              |
| ----------- | ------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `404`       | `DELIVERY_NOTE_NOT_FOUND` | Verify: serie + número inexistentes                                                | Card roja con teléfono y email de contacto                                           |
| `404`       | `DELIVERY_NOTE_NOT_FOUND` | POST: el albarán ya no existe                                                      | Toast «El albarán ya no está disponible para reclamaciones»                          |
| `422`       | `CLAIM_VALIDATION_ERROR`  | `items` inválido: unidades, motivo, descripción, fotos o producto ajeno al albarán | Toast «Revisa los campos marcados» + error inline por producto y campo               |
| `413`       | `PHOTO_TOO_LARGE`         | Alguna foto o el total superan el límite                                           | Toast «Alguna foto supera los 10 MB o el total supera los 100 MB»                    |
| `429`       | `RATE_LIMITED`            | Demasiados intentos en verify o POST (ventana de 60 s)                             | Toast con los segundos de `Retry-After` (60 por defecto si no es legible)            |
| `500`       | `CLAIM_SUBMIT_FAILED`     | Error interno del POST; también el fallback de la UI ante un error de red          | Toast «No hemos podido registrar tu reclamación. Inténtalo de nuevo en unos minutos» |
| `4xx`/`5xx` | Cualquier otro            | No contemplado                                                                     | Toast con el propio código si no hay traducción                                      |

Claves de `errors` del 422 que la UI traduce a campo: `items.{i}.productId`, `items.{i}.incidentReasonId`, `items.{i}.affectedUnits`, `items.{i}.description` y `photos_<productId>`. El resto (`general`, `items`, `photos`, `Idempotency-Key`, campos de archivo desconocidos) solo produce el toast. El error de un campo se borra al editarlo.

### Panel privado

| HTTP  | `errorCode`                     | Cuándo                                         | Comportamiento de la UI                                                               |
| ----- | ------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| `404` | `INCIDENT_NOT_FOUND`            | Detalle o PUT de una incidencia inexistente    | Toast «La incidencia no existe o ha sido eliminada.»; en el detalle vuelve al listado |
| `400` | `INCIDENT_INVALID_STATUS`       | PUT con estado ausente o inválido              | Toast «El estado indicado no es válido»; el estado mostrado no cambia                 |
| `400` | `INCIDENT_COMMENT_INVALID`      | Comentario vacío o de más de 1000 caracteres   | Toast «El comentario no es válido.»; la lista no cambia                               |
| `404` | `INCIDENT_COMMENT_NOT_FOUND`    | PUT o DELETE de un comentario inexistente      | Toast «El comentario no existe o ha sido eliminado.»; la lista no cambia              |
| `400` | `error.nyv.common.bad_request`  | Query inválida (p. ej. `limit` fuera de 1–100) | Toast «Validación fallida (faltan campos o tipo inválido).»                           |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida/expirada           | Refresh del token; si falla, logout y redirección a `/login`                          |
| `403` | `error.nyv.common.forbidden`    | Sesión válida, rol sin permiso                 | Toast «No tienes permisos para realizar esta acción.»                                 |
| —     | _(sin `errorCode`, p. ej. red)_ | Fallo de red o respuesta sin contrato          | Toast «No hemos podido completar la operación. Inténtalo de nuevo.»                   |

### Traducción de códigos en el frontend

- Público: `claims.errors.<errorCode>` en `app/modules/claims/ui/claims.es.ts`; si la clave no existe, se pinta el código tal cual.
- Privado (`useIncidentErrorToast`): si existe `claims.incidents.errors.<errorCode>` se usa esa clave; si no, el código tal cual, de modo que `error.nyv.common.*` se resuelve con `shared.es.ts`. Sin `errorCode`, `claims.incidents.errors.generic`.
- Añadir una traducción por cada `errorCode` nuevo acordado es barato; mientras no exista, se pinta la clave tal cual.

---

## 10. Validaciones y responsabilidades

Las validaciones del frontend **no sustituyen** a las del backend: este debe revalidar todo. Ninguna regla de cliente es una garantía (cualquiera puede llamar a la API directamente).

| Regla                                             | Frontend (hoy)          | Backend (debe)                                              |
| ------------------------------------------------- | ----------------------- | ----------------------------------------------------------- |
| Serie no vacía y número solo dígitos              | Sí                      | Validar formato; mismo error para inválido/inexistente      |
| Serie en mayúsculas                               | Sí (al teclear)         | Normalizar también con `toUpperCase()` (comparación exacta) |
| Albarán existente                                 | No puede                | Consultar en su base de datos → `DELIVERY_NOTE_NOT_FOUND`   |
| De 1 a 100 productos seleccionados                | Sí                      | `items` entre 1 y 100 elementos                             |
| `items` como JSON string bien formado             | Construye               | Parsear y tolerar campos extra dentro de cada objeto        |
| `productId` pertenece al albarán                  | No puede                | **Obligatorio** validar pertenencia                         |
| `incidentReasonId` en el catálogo activo          | Solo lista              | **Obligatorio** validar pertenencia                         |
| `affectedUnits` > 0 y ≤ `units` (decimales)       | Sí                      | **Obligatorio** revalidar contra las unidades de la línea   |
| Descripción entre 1 y 2000 caracteres (`.trim()`) | Sí                      | Revalidar por item                                          |
| Fotos: mín 1 en motivos que las exigen            | Sí                      | Revalidar (motivo ↔ fotos)                                  |
| Fotos: tipo JPEG/PNG/WEBP/HEIC/HEIF               | Sí                      | Revalidar tipo                                              |
| Fotos: 10 MB, 3 por producto, 20 y 100 MB totales | Sí                      | Revalidar; responder `413`/`422` con `errorCode`            |
| Rate limiting / idempotencia                      | Envía `Idempotency-Key` | Implementados en backend (ver sección 11)                   |

**Regla de negocio: reclamaciones repetidas.** Una misma línea de albarán se puede reclamar en reclamaciones distintas, **sin límite acumulado**. Solo se impide repetirla dentro de una misma reclamación, y en cada una `affectedUnits` no puede superar `units`. Por eso el verify devuelve todas las líneas y el frontend no las marca ni las filtra.

---

## 11. Seguridad y anti-abuso

**Endpoints públicos (`verify`, `claim-reasons`, `POST /claims`)**

- **Rate limit real** en `verify` y `POST /claims`: ventana de 60 s, por instancia del servidor, con `429 RATE_LIMITED` y `Retry-After`. Backend debe añadir `exposedHeaders: ['Retry-After']` en CORS para que el navegador la lea; mientras tanto la UI usa 60 s.
- `verify` expone datos de albarán sin autenticación: validar el formato antes de consultar y responder **siempre lo mismo** para «no existe» y «formato inválido» (anti-enumeración).
- `POST /claims`: limitar el tamaño del parser multipart. Una petición válida puede llegar a **100 MB** (20 fotos de hasta 10 MB). Responder `413 PHOTO_TOO_LARGE` si se excede.
- **Idempotencia real:** cabecera `Idempotency-Key` (UUID). El frontend reutiliza la clave en los reintentos manuales y la renueva al cambiar datos o tras un `201`. No hay reintento automático. Un reintento con la misma clave devuelve el tracking anterior.
- El token de sesión (si el visitante la tuviera) es opcional: el backend lo ignora o lo acepta, nunca lo exige.

**Endpoints privados (`incidents`)**

- `Authorization: Bearer <accessToken>` obligatorio en los tres; `$api` lo inyecta automáticamente.
- Roles: lectura (`GET`) para `admin`/`commercial`; `PUT` de estado solo `admin`. Devolver `401 error.nyv.common.unauthorized` / `403 error.nyv.common.forbidden` con el contrato común. Las URL de las fotos son públicas de S3 (sin caducidad, con tres UUID en la ruta); pendiente de producto aceptarlo o pasar a URL firmadas.

**Transversal**

- **CORS:** permitir el origen del frontend y los métodos `GET, POST, PUT`; cabeceras `Content-Type, Authorization, Accept, Idempotency-Key`. `multipart/form-data` con `Authorization` dispara preflight `OPTIONS`.
- **Charset UTF-8** (descripciones y nombres de fichero con acentos).
- **Respuestas JSON** también en errores.
- **Timestamps ISO 8601 UTC.**

---

## 12. Mock vs. realidad

El frontend usa el **backend real por defecto** (`public.useClaimMocks = false`). Los mocks son **opcionales** (`NUXT_PUBLIC_USE_CLAIM_MOCKS=true`) para desarrollar sin backend y reproducir el 422 inline. Diferencias:

| Aspecto                        | Mock (opcional)                                                                                 | Backend real                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Verificar albarán              | `99999` → 404, `11111` → lista vacía, cualquier otro → 4 productos con UUID                     | Consulta real; `404` si no existe                           |
| Catálogo de motivos            | Constante en `claimMock.ts`                                                                     | Catálogo activo en base de datos, con `id` estables         |
| `POST /claims`                 | Devuelve `RMA-######` aleatorio sin persistir; sin idempotencia real                            | Persiste reclamación + incidencias y devuelve tracking real |
| Nexo público → privado         | **No existe**: la semilla del panel es independiente                                            | El POST crea las incidencias que aparecerán en el panel     |
| Cliente de la incidencia       | Fijo en la semilla del mock (incluye un cliente con nulos y otro con dos emails)                | Datos actuales de la ficha ERP; pueden ser `null`           |
| `affectedUnits`                | Valor fijo por fila de la semilla (panel); en el POST, validación `affectedUnits > units` → 422 | Lo envía el cliente en el POST (`affectedUnits`)            |
| Cambio de estado               | Mutación en memoria (se pierde al recargar)                                                     | Persistencia real                                           |
| Errores reproducibles en local | `/incidents/999` → `INCIDENT_NOT_FOUND`; PUT inválido → `INCIDENT_INVALID_STATUS`               | Respuestas reales `400`/`401`/`403`/`404`                   |
| Retardos                       | ~600 ms simulados                                                                               | Latencia real                                               |

Referencia de semilla detallada (14 incidencias, 5 clientes, detalle y fotos): contrato privado, sección «Semilla del mock».

---

## 13. Preguntas abiertas y decisiones pendientes

1. ~~**Unidades afectadas (`affectedUnits`)**~~ — **Cerrada.** Opción (b): el item del POST incluye `affectedUnits` (número > 0, ≤ `units`, con decimales), obligatorio.
2. ~~**Entidad «reclamación» y materialización en servidor**~~ — **Cerrada.** El POST crea las incidencias y quedan disponibles en el panel. Mostrar el `trackingNumber` o agrupar incidencias por reclamación en el panel queda fuera de alcance (SPEC 11).
3. ~~**Asociación albarán → cliente**~~ — **Cerrada.** El backend resuelve el cliente desde el albarán y el panel recibe los **datos actuales de la ficha ERP**: `name`, `businessName`, `cif`, `email` y `phone` pueden ser `null`, y `email` puede traer varias direcciones separadas por `;`.
4. ~~**Numeraciones y formatos (`trackingNumber`)**~~ — **Cerrada.** `RMA-` + al menos 6 dígitos. Sigue pendiente confirmar el formato de `incidentNumber` (`INC-2026-0048` en el mock) y si el `trackingNumber` será consultable públicamente (fuera de alcance).
5. ~~**Fotos: límites y `413`**~~ — **Cerrada.** JPEG, PNG, WEBP y HEIC/HEIF; 10 MB por foto, 3 por producto, 20 por reclamación y 100 MB en total; `413 PHOTO_TOO_LARGE`. El almacenamiento y la `url` servible del detalle se tratan en la SPEC 11.
6. ~~**Idempotencia y duplicados**~~ — **Cerrada.** Cabecera `Idempotency-Key`; reintento manual con la misma clave, renovada al cambiar datos o tras un `201`. Una misma línea sí puede reclamarse en reclamaciones distintas.
7. ~~**Catálogo de motivos**~~ — **Cerrada.** Ids UUID estables y códigos fijos; se mantienen las etiquetas del frontend y la regla de foto fija (`claimReasonRequiresPhotos`). Sigue sin definirse quién crea/edita motivos.
8. ~~**Estados: «sin máquina de estados»**~~ — **Cerrada.** Cualquier transición, idempotente y sin historial; gana el último cambio si dos admins coinciden. Se mantiene la etiqueta «En trámite» para `in_progress`. Notificaciones al cliente e historial quedan fuera de alcance.
9. ~~**Zona horaria y fechas**~~ — **Cerrada.** ISO 8601 UTC en todas las respuestas; el listado ordena por `createdAt` desc y no hay filtros de fecha. Los ids del panel son UUID.
10. ~~**Protección del paso 1**~~ — **Cerrada.** Sin token de sesión; rate limit real (60 s, `429 RATE_LIMITED`) y anti-enumeración. Pendiente en backend: exponer `Retry-After` por CORS.
11. **Comentarios internos: confirmación de backend.** Pendiente de acordar: los códigos `INCIDENT_COMMENT_INVALID` e `INCIDENT_COMMENT_NOT_FOUND`, el orden `createdAt` descendente de `comments[]`, que las tres mutaciones devuelvan el detalle completo (no `204`) y que `author.id` coincida con el id del perfil de sesión (si no, hará falta un `isOwn` por comentario).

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

1. El cliente abre `/claims` y verifica la serie `PS26` y el número `3074` (en la semilla de incidencias pertenece a Sabor Andaluz, `idClient` 552).
2. Selecciona dos productos: «Aceite de oliva virgen extra 1 L» (dañado, con 1 foto) y «Queso manchego curado 3 kg» (cantidad errónea, sin foto).
3. Envía el POST con la cabecera `Idempotency-Key: 0b9f6d58-2c1f-4f9e-8a4d-5c1e3a7b9d10` (campos principales):

```
deliveryNoteSeries: PS26
deliveryNoteNumber: 3074
items: [
  { "productId": "<uuid-1>", "incidentReasonId": "<uuid-motivo-1>", "affectedUnits": 1, "description": "El envase llegó roto y perdió producto" },
  { "productId": "<uuid-3>", "incidentReasonId": "<uuid-motivo-3>", "affectedUnits": 0.5, "description": "Faltan 0,5 kg de lo servido" }
]
photos_<uuid-1>: rotura.jpg
```

4. Respuesta `201`: `{ "trackingNumber": "RMA-123456" }` → pantalla de éxito.
5. Efecto esperado: 1 reclamación + **2 incidencias `pending`** (una con foto, otra sin), visibles en `/incidents` para el cliente Sabor Andaluz, y gestionables después desde el detalle.

### D. Ficheros fuente y specs

Ficheros del frontend que definen el comportamiento descrito:

| Fichero                                                       | Contenido                                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `app/modules/claims/infra/claimRepository.ts`                 | Adaptador HTTP/mock del flujo público                                                             |
| `app/modules/claims/infra/incidentRepository.ts`              | Adaptador HTTP/mock del panel privado                                                             |
| `app/modules/claims/infra/claimsApiPaths.ts`                  | Rutas de los endpoints                                                                            |
| `app/modules/claims/infra/dto/`                               | DTOs (`DeliveryNoteDto`, `ClaimReasonDto`, `ClaimReceiptDto`, `IncidentDto`, `IncidentDetailDto`) |
| `app/modules/claims/infra/mock/claimMock.ts`                  | Mock público opcional (verify, catálogo y POST)                                                   |
| `app/modules/claims/infra/mock/incidentMock.ts`               | Mock privado (semilla, filtros, paginación, PUT en memoria)                                       |
| `app/modules/claims/ui/composables/useClaimFlow.ts`           | Pasos, validaciones y errores del flujo público                                                   |
| `app/modules/claims/ui/composables/useIncidents.ts`           | Listado: filtros con debounce, paginación y errores                                               |
| `app/modules/claims/ui/composables/useIncidentDetail.ts`      | Detalle: carga, cambio de estado, comentarios, `canUpdateStatus` y `canComment`                   |
| `app/modules/claims/ui/components/IncidentDetailComments.vue` | Zona de comentarios: formulario, lista, edición en línea y modal de borrado                       |
| `app/modules/claims/ui/components/IncidentDetailPhotos.vue`   | Columna de miniaturas de fotos y modal                                                            |
| `app/modules/claims/ui/composables/useIncidentErrorToast.ts`  | Toast de error del panel: clave específica, código tal cual o mensaje genérico                    |
| `app/modules/claims/ui/components/IncidentPhotoFallback.vue`  | Recuadro «Vista previa no disponible» + «Descargar» para fotos que no cargan                      |
| `app/modules/claims/ui/claims.es.ts`                          | i18n: motivos, estados, errores y textos                                                          |
| `app/modules/shared/infra/Error.ts`                           | Contrato común de error                                                                           |
| `app/middleware/auth.global.ts` y `app/middleware/role.ts`    | Protección de rutas (sesión y rol)                                                                |
| `app/plugins/api.ts`                                          | Bearer, refresh de token y logout ante `401`                                                      |

Mapa specs → secciones de este documento:

| Spec                                                  | Aporta                                                                                                      | Secciones             |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------- |
| `specs/01-reclamaciones-publicas.md`                  | Flujo público completo                                                                                      | 2, 5                  |
| `specs/10-reclamaciones-publicas-contrato-backend.md` | Contrato final del flujo público (serie + número, `affectedUnits`, idempotencia, errores por campo)         | 2, 5, 8–13            |
| `specs/02-incidencias-endpoints-y-listado.md`         | Contrato de incidencias y listado                                                                           | 6.1, 7, 9             |
| `specs/03-detalle-incidencia.md`                      | Detalle y cambio de estado                                                                                  | 6.2, 6.3, 7           |
| `specs/04-listado-incidencias-datos-cliente.md`       | Datos de cliente y separación de documentos                                                                 | 6.1, 6.2, 8           |
| `specs/11-panel-incidencias-contrato-backend.md`      | Panel alineado con el contrato final (nulos, serie, emails, fotos HEIC, decimales, errores)                 | 3, 6, 9, 13           |
| `specs/12-comentarios-detalle-incidencia.md`          | Comentarios internos y nuevo layout del detalle (fotos en miniatura)                                        | 2, 3, 6.2, 6.4, 9, 13 |
| `specs/15-pulido-ux-critique.md`                      | Tabla de incidencias de 5 columnas, filtro «Solo pendientes», ayuda del paso 1 y estilo del botón de estado | 5.1, 6.1, 6.2         |
| `specs/17-ajustes-ux-tablas-filtros-dashboard.md`     | Pie de tabla con total y salto de página, «Limpiar filtros» en el listado                                   | 6.1                   |
