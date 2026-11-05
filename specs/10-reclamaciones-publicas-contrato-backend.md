# SPEC 10 — Reclamaciones públicas: alinear con el contrato final de backend

> **Status:** aprobado
> **Depends on:** SPEC 01
> **Date:** 2026-11-05
> **Objective:** Adaptar el flujo público `/claims` al contrato real de backend (serie + número de albarán, unidades afectadas, idempotencia, errores por campo y nuevas reglas de fotos) y activar el backend real por defecto.

## Why this spec exists

Backend ha entregado los seis endpoints de reclamaciones (`claims-frontend-api.md`, rama `feature/UN_8001_claims`, 5 de noviembre de 2026). El flujo público se construyó en la SPEC 01 contra un contrato provisional, y el real lo rompe en varios puntos:

- **El albarán se identifica por serie + número** (`PS26` / `3074`), no por un único número. Cambian el verify, el POST y el paso 1.
- **`affectedUnits` es obligatorio en cada item del POST**: número mayor que 0, como máximo `units` y con decimales. Esto cierra la pregunta abierta nº 1 del documento funcional con la opción (b).
- **Idempotencia** con la cabecera `Idempotency-Key`.
- **El 422 trae `errors` por campo** (`items.{i}.affectedUnits`, `photos_<productId>`…), lo que permite marcar el producto y el campo exactos.
- **Códigos nuevos y fijos:** `RATE_LIMITED` (429, con `Retry-After`), `PHOTO_TOO_LARGE` (413), `CLAIM_VALIDATION_ERROR` (422) y `CLAIM_SUBMIT_FAILED` (500).
- **Fotos más restringidas:** solo JPEG, PNG, WEBP y HEIC/HEIF, como mucho 20 por reclamación y 100 MB en total. La descripción admite como máximo 2000 caracteres.
- **Ids en UUID**, nombres del ERP con espacios al final y unidades con decimales.

Además, hoy los toasts del flujo público pasan el `errorCode` sin el prefijo `claims.errors.`. Por eso muestran la clave en vez del texto traducido.

El panel privado (`/incidents`) se adapta en la SPEC 11.

## Scope

**In:**

- **Paso 1 — serie + número** (`ClaimStepDeliveryNote.vue`):
  - Dos inputs en la misma fila: «Serie *» (placeholder «Ej. PS26») y «Número *» (placeholder «Ej. 3074», `inputmode="numeric"`).
  - La serie se pasa a mayúsculas mientras se escribe (`toUpperCase()` en el `v-model`), así que el usuario ve y envía `PS26` aunque teclee `ps26`. Backend compara la serie de forma exacta, y todas las series de la base están en mayúsculas.
  - `Siguiente` está habilitado solo si la serie, tras `trim()`, tiene contenido y el número, tras `trim()`, cumple `/^\d+$/`.
  - Editar cualquiera de los dos limpia la card de error.
  - Se llama a `GET /claims/delivery-notes/verify?deliveryNoteSeries=…&deliveryNoteNumber=…` con los dos valores recortados.
  - La card roja del 404 cambia de texto: «No encontramos ningún albarán con esa serie y número» y «Revisa los datos o contacta con nuestro equipo y te ayudamos». Los botones de teléfono y email se mantienen.
  - Un 429 muestra un toast con los segundos de `Retry-After` (ver Errores).
  - El texto `demoHint` solo se muestra con `useClaimMocks = true` y se actualiza a las reglas del mock nuevo.
- **Paso 2 — productos** (`ClaimStepProducts.vue`, `ClaimProductCard.vue`):
  - El subtítulo usa la serie y el número **normalizados que devuelve el verify**: «Albarán PS26 / 3074 · Selecciona uno o varios.»
  - Las unidades se formatean en `es-ES` con decimales (`1,25 uds`).
  - Con `products: []` se muestra «Este albarán no tiene productos que se puedan reclamar.» y `Continuar` queda deshabilitado.
  - Como máximo 100 productos seleccionados (límite de backend). `Continuar` se deshabilita por encima.
- **Paso 3 — unidades afectadas** (`ClaimIncidentForm.vue`):
  - Campo nuevo «Unidades afectadas *» entre Motivo y Descripción.
  - Input numérico **vacío por defecto** (`null`), con decimales (`step="any"`, `inputmode="decimal"`) y la ayuda «Máximo {units}».
  - Si tiene valor y no es mayor que 0 y como mucho `units`, se marca en línea: «Indica una cantidad mayor que 0 y de como máximo {units}».
  - El envío sigue deshabilitado hasta que todas las cards tengan unidades válidas.
- **Paso 3 — descripción:** `maxlength="2000"` y contador «{n}/2000». Para enviar: entre 1 y 2000 caracteres tras `trim()`.
- **Paso 3 — fotos:**
  - `accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"`.
  - Al añadir se valida, en este orden:
    1. Tipo, por `file.type` o por extensión `.heic`/`.heif`.
    2. 10 MB por foto.
    3. 3 por producto.
    4. 20 en toda la reclamación.
    5. 100 MB en total.
  - Cada regla tiene su toast y no se añade ninguna foto del lote que falla.
  - Si la miniatura no carga (HEIC fuera de Safari), se muestra un recuadro con icono `i-lucide-image` y el nombre del fichero, con el botón de quitar.
- **Envío** (`claimRepository.submitClaim`):
  - Campos del multipart: `deliveryNoteSeries` y `deliveryNoteNumber` (los normalizados del verify), `items` como string JSON con `{ productId, incidentReasonId, affectedUnits, description }` y `photos_<productId>` con `append(key, file, file.name)`.
  - `affectedUnits` se envía como `number`.
  - Cabecera `Idempotency-Key`. No se pone `Content-Type` a mano.
- **Idempotencia** (`useClaimFlow`):
  - Al pulsar `Enviar`, si no hay clave se genera con `crypto.randomUUID()`.
  - Los reintentos manuales (otra pulsación tras un 500 o un error de red) **reutilizan la misma clave**.
  - La clave se vacía si cambia cualquier dato (serie, número, selección o cualquier borrador), tras un 201 (con `reset()`) y si el 422 trae `errors["Idempotency-Key"]`.
  - `Enviar` está deshabilitado y con `loading` mientras la petición está en curso. Ya es así hoy.
- **Errores del POST — inline + toast:**
  - **422 `CLAIM_VALIDATION_ERROR`:**
    - Toast «Revisa los campos marcados».
    - `errors` se traduce a errores por producto y campo. `items.{i}.*` se resuelve con el índice `i` del array enviado, y `photos_<productId>` directamente.
    - Cada card pinta el error bajo su campo con un texto propio de ese campo (ver Data model). No se usa el `message` en inglés.
    - El error de un campo se borra al editar ese campo. Los de un producto se borran al deseleccionarlo.
    - Las claves generales (`general`, `items`, `photos`, `Idempotency-Key`, campos de archivo desconocidos) solo producen el toast.
  - **413 `PHOTO_TOO_LARGE`, 404 `DELIVERY_NOTE_NOT_FOUND` y 500 `CLAIM_SUBMIT_FAILED`:** toast con su texto (`claims.errors.<code>`).
  - **429 `RATE_LIMITED`:** toast «Has hecho demasiados intentos. Espera {seconds} segundos y vuelve a intentarlo.».
    - `seconds` se lee de `error.response.headers.get('Retry-After')`.
    - Si la cabecera no llega o no es legible, se usan **60 segundos**: es la ventana de los dos límites (verify y POST).
    - Hoy el navegador no la puede leer porque CORS no la expone. Backend añadirá `exposedHeaders: ['Retry-After']` y, a partir de entonces, se usará el valor real sin tocar el frontend.
  - **Sin `errorCode`** (error de red): toast `CLAIM_SUBMIT_FAILED`.
- **Toasts traducidos:** todo error del flujo público se pinta como `claims.errors.<errorCode>` si existe la clave (`te`), y si no como el código tal cual. Esto corrige el bug actual.
- **`useErrorToast.showError`** acepta un segundo parámetro opcional `params` para interpolar (necesario para `{seconds}`). Las llamadas existentes no cambian.
- **Contrato común de error** (`app/modules/shared/infra/Error.ts`): `message: string | string[]` y `errors?: Record<string, string[]>`.
- **Mocks** (`claimMock.ts`): se actualizan al contrato nuevo y el flag pasa a `false` por defecto (ver Data model).
- **Documentación:** reescribir `docs/claims-endpoints.md` y las partes públicas de `docs/claims-flujo-funcional.md` (ver el paso 9 del plan).
- Verificación con el MCP de Playwright contra el backend real y contra los mocks, en claro y oscuro, en escritorio y móvil.

**Out of scope (for future specs):**

- Panel privado `/incidents` (listado, detalle y estado): SPEC 11.
- Reintento automático del POST.
- Compresión o redimensionado de fotos en cliente.
- Convertir HEIC a JPEG en cliente.
- Distinguir productos por unidad y por peso para forzar enteros (no hay dato en el verify).
- Lectura del QR o prerrelleno de serie y número desde la URL.
- Persistir el flujo al refrescar.
- Cambiar las etiquetas de motivos a los textos sugeridos por backend: se mantienen las nuestras.
- Tests automatizados.

## Data model

```ts
// infra/queries/VerifyDeliveryNoteQuery.ts
type VerifyDeliveryNoteQuery = {
  deliveryNoteSeries: string
  deliveryNoteNumber: string // solo dígitos
}

// infra/dto/DeliveryNoteDto.ts
type DeliveryNoteDto = {
  deliveryNoteSeries: string // normalizada
  deliveryNoteNumber: string // normalizado, sin ceros a la izquierda
  products: DeliveryNoteProductDto[] // id: UUID; units: number con decimales
}

// domain/DeliveryNote.ts (nuevo)
type DeliveryNote = {
  series: string
  number: string
  products: ClaimProduct[]
}
// buildDeliveryNote(dto); el repositorio devuelve DeliveryNote en lugar de ClaimProduct[]

// domain/ClaimProduct.ts: buildClaimProduct aplica trim() a name y reference

// domain/ClaimLimits.ts (nuevo)
const CLAIM_LIMITS = Object.freeze({
  maxItems: 100,
  maxDescriptionLength: 2000,
  maxPhotoSizeBytes: 10 * 1024 * 1024,
  maxPhotosPerProduct: 3,
  maxPhotosPerClaim: 20,
  maxTotalPhotoSizeBytes: 100 * 1024 * 1024,
  acceptedPhotoTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
  acceptAttribute: 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'
})

// domain/ClaimValidationErrors.ts (nuevo)
type ClaimItemField = 'product' | 'incidentReasonId' | 'affectedUnits' | 'description' | 'photos'
type ClaimFieldErrors = Record<string /* productId */, Partial<Record<ClaimItemField, true>>>
// buildClaimFieldErrors(errors: Record<string, string[]>, productIds: string[]): ClaimFieldErrors
//   items.{i}.productId        → [productIds[i]].product
//   items.{i}.incidentReasonId → [productIds[i]].incidentReasonId
//   items.{i}.affectedUnits    → [productIds[i]].affectedUnits
//   items.{i}.description      → [productIds[i]].description
//   photos_<productId>         → [productId].photos
//   resto                      → se ignora (solo toast)

// infra/command/SubmitClaimCommand.ts
type SubmitClaimItemCommand = {
  product: ClaimProduct
  incidentReasonId: string
  affectedUnits: number
  description: string
  photos: File[]
}
type SubmitClaimCommand = {
  deliveryNoteSeries: string
  deliveryNoteNumber: string
  idempotencyKey: string
  items: SubmitClaimItemCommand[]
}

// ui/composables/useClaimFlow.ts
type IncidentDraft = {
  incidentReasonId: string
  affectedUnits: number | null // nuevo, null = vacío
  description: string
  photos: File[]
}
// estado nuevo: deliveryNoteSeries, deliveryNoteNumber (inputs), deliveryNote (DeliveryNote | null),
// fieldErrors (ClaimFieldErrors), idempotencyKey (string)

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

// app/modules/shared/utils/number.ts (nuevo)
// formatNumber(value: number, locale = 'es-ES') → Intl.NumberFormat con maximumFractionDigits: 10
```

Textos inline por campo (`claims.step3.fieldErrors.*`):

| Campo              | Texto                                                                 |
| ------------------ | --------------------------------------------------------------------- |
| `product`          | Este producto ya no se puede reclamar. Vuelve a consultar el albarán. |
| `incidentReasonId` | Este motivo ya no está disponible. Elige otro.                        |
| `affectedUnits`    | Indica una cantidad mayor que 0 y de como máximo {units}.             |
| `description`      | Describe la incidencia (máximo 2000 caracteres).                      |
| `photos`           | Revisa las fotos: de 1 a 3, en JPG, PNG, WEBP o HEIC.                 |

Errores nuevos en `claims.errors.*`:

| Clave                     | Texto                                                                           |
| ------------------------- | ------------------------------------------------------------------------------- |
| `DELIVERY_NOTE_NOT_FOUND` | El albarán ya no está disponible para reclamaciones.                            |
| `CLAIM_VALIDATION_ERROR`  | Revisa los campos marcados.                                                     |
| `PHOTO_TOO_LARGE`         | Alguna foto supera los 10 MB o el total supera los 100 MB.                      |
| `RATE_LIMITED`            | Has hecho demasiados intentos. Espera {seconds} segundos y vuelve a intentarlo. |
| `CLAIM_SUBMIT_FAILED`     | No hemos podido registrar tu reclamación. Inténtalo de nuevo en unos minutos.   |

Toasts nuevos de fotos en `claims.step3.*`: `photoTypeError` («Formato no admitido. Usa JPG, PNG, WEBP o HEIC.»), `photoClaimLimitError` («Puedes adjuntar como máximo 20 fotos por reclamación.») y `photoTotalSizeError` («Las fotos no pueden superar 100 MB en total.»).

Mock (`claimMock.ts`), con `useClaimMocks: false` por defecto en `nuxt.config.ts` y `NUXT_PUBLIC_USE_CLAIM_MOCKS=false` en `.env.example`:

- **Verify:** normaliza el número quitando los ceros a la izquierda.
  - Número `99999` → 404 `DELIVERY_NOTE_NOT_FOUND`.
  - Número `11111` → `products: []`.
  - Cualquier otro → 4 productos con id UUID. Uno lleva `units: 2.5` y otro tiene el nombre con espacio al final.
- **Motivos:** los 6 con los UUID reales del documento de backend.
- **POST:**
  - Si algún item tiene `affectedUnits > product.units` → 422 `CLAIM_VALIDATION_ERROR` con `errors["items.{i}.affectedUnits"]`.
  - Si no → `RMA-` + 6 dígitos.

## Implementation plan

1. **Contrato común y utilidades:**
   - `Error.ts` con `message: string | string[]` y `errors?`.
   - `showError(key, params?)` en `useErrorToast`.
   - `shared/utils/number.ts` con `formatNumber`.
   - Comprobación: `pnpm lint` sin errores. El resto de módulos no cambia.
2. **Verify con serie + número (dominio e infra):**
   - Query y DTO con serie y número.
   - `DeliveryNote` y `buildDeliveryNote`.
   - `trim()` en `buildClaimProduct`.
   - El repositorio devuelve `DeliveryNote`.
   - Mock del verify actualizado.
   - `useClaimFlow` con `deliveryNoteSeries`, `deliveryNoteNumber` y `deliveryNote`, y la nueva `canContinueStep1`.
3. **Paso 1 con dos campos** (en el mismo commit que el paso 2, para que el flujo no quede roto):
   - Inputs de serie y número y textos de la card 404.
   - `demoHint` solo con mocks.
   - Toast traducido con `claims.errors.<code>` (429 con `Retry-After`).
   - Comprobación con mocks: `PS26`/`3074` avanza, `99999` muestra la card y editar la limpia.
4. **Paso 2:**
   - Subtítulo con serie / número normalizados.
   - Unidades con `formatNumber`.
   - Estado vacío para `products: []` y límite de 100.
   - Comprobación: `11111` muestra el mensaje y `Continuar` queda deshabilitado.
5. **Unidades afectadas y descripción:**
   - `affectedUnits` en `IncidentDraft`, `updateAffectedUnits` y el input en `ClaimIncidentForm` con validación en línea.
   - `maxlength` y contador en la descripción.
   - `canSubmit` actualizado.
   - Comprobación: con `0`, con más de `units` o con el campo vacío no se puede enviar. Con `0,5` sí.
6. **Fotos:**
   - `CLAIM_LIMITS` y validaciones en `addPhotos`.
   - `accept` nuevo.
   - Recuadro alternativo cuando la miniatura no carga.
   - Toasts nuevos.
   - Comprobación: un `.gif` se rechaza, la cuarta foto de un producto también, y un `.heic` se añade con el recuadro alternativo.
7. **Envío con idempotencia:**
   - Command con serie, número, `idempotencyKey` y `affectedUnits`.
   - `submitClaim` con la cabecera y `append(key, file, file.name)`.
   - Generar, reutilizar y vaciar la clave en `useClaimFlow`.
   - Mock del POST actualizado.
   - Comprobación: en la pestaña Network del MCP, dos pulsaciones tras un 500 simulado llevan la misma clave, y tras cambiar una descripción la clave es otra.
8. **Errores 422 inline:**
   - `ClaimValidationErrors.ts` con `buildClaimFieldErrors`.
   - `fieldErrors` en `useClaimFlow`, que se limpia al editar o deseleccionar.
   - Prop `errors` en `ClaimIncidentForm` con `UFormField :error`, y alerta de card para `product`.
   - Toasts de 413, 404 y 500.
   - Comprobación con mock: unidades mayores que `units` marcan ese campo en esa card, y al editarlo desaparece el error.
9. **Documentación:**
   - Reescribir `docs/claims-endpoints.md` con el contrato final en su formato actual:
     - Serie + número.
     - `affectedUnits`.
     - `Idempotency-Key`.
     - Rate limits.
     - Catálogo de `errorCode` y claves de `errors`.
     - Reglas de fotos.
     - UUID.
     - Tipos TypeScript.
   - Actualizar en `docs/claims-flujo-funcional.md`:
     - Glosario (§2).
     - Flujo público (§5).
     - Trazabilidad (§8).
     - Errores públicos (§9).
     - Validaciones (§10), con la regla de negocio de reclamaciones repetidas: una misma línea se puede reclamar en reclamaciones distintas, sin límite acumulado. Solo se impide repetirla dentro de una misma reclamación, y en cada una `affectedUnits` no puede superar `units`.
     - Serie en mayúsculas: el frontend la normaliza al escribir y backend también la normalizará.
     - Seguridad (§11: rate limit e idempotencia reales).
     - «Mock vs. realidad» (§12: el mock pasa a ser opcional).
     - Cerrar las preguntas abiertas resueltas (§13: nº 1, 4, 5, 6, 7 y 10).
     - Anexo C con serie, número y `affectedUnits`.
   - Comprobación: ningún documento dice ya «el POST no envía unidades» ni «número de albarán» como dato único.
10. **Backend real por defecto:**
    - `useClaimMocks: false` en `nuxt.config.ts` y la variable en `.env.example`.
    - Verificación MCP completa del flujo contra `NUXT_PUBLIC_API_BASE`.

## Acceptance criteria

- [ ] El paso 1 muestra los campos «Serie *» y «Número *». `Siguiente` está deshabilitado si la serie está vacía o el número contiene algo distinto de dígitos.
- [ ] Verificar `PS26` / `3074` hace `GET /claims/delivery-notes/verify?deliveryNoteSeries=PS26&deliveryNoteNumber=3074` y lleva al paso 2.
- [ ] Un albarán inexistente muestra la card roja «No encontramos ningún albarán con esa serie y número». Editar la serie o el número la oculta.
- [ ] Escribir `ps26` en «Serie» muestra `PS26` en el input, y el verify se llama con `deliveryNoteSeries=PS26`.
- [ ] Superar el rate limit del verify muestra el toast con los segundos de `Retry-After`, o con 60 segundos si la cabecera no es legible, nunca una clave sin traducir.
- [ ] El subtítulo del paso 2 muestra «Albarán {serie} / {número}» con los valores normalizados de la respuesta (por ejemplo, `003074` se muestra como `3074`).
- [ ] Un producto con `units: 2.5` se muestra como «2,5 uds», y los nombres con espacios al final se pintan recortados.
- [ ] Un albarán con `products: []` muestra «Este albarán no tiene productos que se puedan reclamar.» y no permite continuar.
- [ ] Cada card del paso 3 tiene «Unidades afectadas *» vacío al entrar, con la ayuda «Máximo {units}».
- [ ] Con unidades vacías, `0`, negativas o mayores que `units`, `Enviar reclamación` está deshabilitado. Con un valor no vacío e inválido, el error se muestra bajo el campo.
- [ ] La descripción no admite más de 2000 caracteres y muestra el contador «{n}/2000».
- [ ] Añadir un `.gif` muestra «Formato no admitido. Usa JPG, PNG, WEBP o HEIC.» y no se adjunta.
- [ ] No se pueden adjuntar más de 3 fotos por producto, más de 20 en total ni más de 100 MB en total. Cada caso muestra su toast.
- [ ] Una foto HEIC se adjunta y, si el navegador no la previsualiza, se ve un recuadro con el nombre del fichero y el botón de quitar.
- [ ] El POST se envía como `multipart/form-data` con `deliveryNoteSeries`, `deliveryNoteNumber`, `items` (con `affectedUnits` numérico en cada elemento) y los ficheros `photos_<uuid>` con su nombre original.
- [ ] El POST lleva la cabecera `Idempotency-Key` con un UUID, y no lleva un `Content-Type` puesto a mano.
- [ ] Tras un error 500 o de red, volver a pulsar `Enviar` reenvía la misma `Idempotency-Key`.
- [ ] Tras modificar cualquier dato del formulario o tras un envío correcto, el siguiente envío lleva una `Idempotency-Key` distinta.
- [ ] Un 422 con `errors["items.1.affectedUnits"]` muestra el toast «Revisa los campos marcados» y el error bajo «Unidades afectadas» de la segunda card. Las demás cards no muestran errores.
- [ ] Un 422 con `errors["photos_<id>"]` marca las fotos de la card de ese producto.
- [ ] Editar el campo con error borra ese error.
- [ ] Un 413 muestra «Alguna foto supera los 10 MB o el total supera los 100 MB.».
- [ ] Un 500 `CLAIM_SUBMIT_FAILED` muestra «No hemos podido registrar tu reclamación. Inténtalo de nuevo en unos minutos.».
- [ ] Ningún toast del flujo público muestra una clave en mayúsculas sin traducir para los códigos documentados.
- [ ] Un envío correcto muestra la pantalla de éxito con el `trackingNumber` del backend (`RMA-` + al menos 6 dígitos). La incidencia aparece en `/incidents` como `pending`.
- [ ] Con `NUXT_PUBLIC_USE_CLAIM_MOCKS=true`, el mock cumple:
  - `99999` da 404.
  - `11111` da la lista vacía.
  - Unidades mayores que `units` dan el 422 inline.
  - El aviso de demo describe estas reglas.
- [ ] Sin la variable, `useClaimMocks` vale `false` y las llamadas van a `NUXT_PUBLIC_API_BASE`.
- [ ] `docs/claims-endpoints.md` documenta serie + número, `affectedUnits`, `Idempotency-Key`, rate limits, `errors` del 422, reglas de fotos y UUID.
- [ ] `docs/claims-flujo-funcional.md` tiene cerradas las preguntas 1, 4, 5, 6, 7 y 10 de §13, y §5 y §12 describen el flujo y el mock nuevos.
- [ ] Claro, oscuro, escritorio y móvil se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** dos campos (serie y número) en el paso 1. Validan cada parte por separado y evitan parsear un formato libre.
- **No:** un único input que se parte en el frontend. El separador sería ambiguo y frágil.
- **Sí:** se envían al POST la serie y el número **normalizados del verify**, no los tecleados, como recomienda backend.
- **Sí:** la serie se pasa a mayúsculas mientras se escribe. Backend compara de forma exacta (`ps26` da 404) y todas las series de la base están en mayúsculas. Backend añadirá también `toUpperCase()` en el verify y el POST, para cualquier cliente.
- **Sí:** 60 segundos por defecto cuando `Retry-After` no es legible. Es la ventana de los dos rate limits, según backend.
- **Sí:** el verify devuelve todas las líneas, aunque ya se hayan reclamado antes, y el frontend no las marca ni las filtra. Es una decisión de negocio cerrada (decisión 18 del traspaso de backend): no hay límite acumulado entre reclamaciones.
- **Sí:** «Unidades afectadas» vacío y obligatorio. Obliga a indicar la cantidad de forma consciente.
- **No:** precargar con `units` o con `1`. Precargar con `units` haría que, por defecto, se reclamase más de lo afectado, y `1` no encaja con productos a peso.
- **Sí:** se aceptan decimales en todos los productos. El verify no indica si un producto se vende por unidad o por peso.
- **Sí:** errores 422 inline más toast, con un texto por **campo** (no por mensaje). Backend pide basarse en la clave, porque los `message` son técnicos y pueden cambiar.
- **No:** traducir los `message` en inglés de backend.
- **Sí:** reintento manual con la misma `Idempotency-Key`. La clave se renueva al cambiar datos o tras un 201.
- **No:** reintento automático. Añade complejidad que nadie ha pedido.
- **Sí:** se mantienen los mocks, actualizados al contrato nuevo, con el flag a `false` por defecto. Sirven para desarrollar sin backend y para reproducir el 422 inline.
- **Sí:** el flag se pasa a `false` en esta spec, aunque también afecta al panel. El panel funciona con el backend real. La SPEC 11 solo añade robustez (nulos, serie, emails, HEIC).
- **Sí:** se mantienen nuestras etiquetas de motivos. Los textos nuevos (429, 413, 422 y lista vacía) se inspiran en la sección 7 del documento de backend.
- **Sí:** `useErrorToast.showError` acepta `params`. Es el cambio mínimo para interpolar `{seconds}` sin crear otro toast.
- **Sí:** los toasts del flujo público usan `claims.errors.<code>` con fallback al código. Corrige que hoy se vea la clave.
- **No:** compresión ni conversión HEIC en cliente. Backend acepta HEIC y el límite de 10 MB basta para fotos de móvil.

## Risks

| Risk                                                                                                        | Mitigation                                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `input type="number"` en algunos navegadores no acepta la coma decimal española                             | `inputmode="decimal"` y `step="any"`. Se verifica en Chrome y Safari móvil con el MCP. Si falla, se pasa a un input de texto que normalice la coma a punto.          |
| `Retry-After` no es accesible por CORS: hoy `enableCors` no tiene `exposedHeaders` (confirmado por backend) | Fallback a 60 segundos. **Pendiente en backend:** añadir `exposedHeaders: ['Retry-After']` en `main.ts`. Al hacerlo se usa el valor real sin cambios en el frontend. |
| `items.{i}` se resuelve con un orden distinto al enviado                                                    | `buildClaimFieldErrors` recibe la misma lista de `productIds` con la que se construyó `items` en ese envío.                                                          |
| Un cliente reclama varias veces la misma línea en reclamaciones distintas                                   | Comportamiento aceptado por negocio (decisión 18 de backend). `Product is not claimable` solo aparece si la línea no es de ese albarán.                              |
| La serie distingue mayúsculas en backend (`ps26` da 404)                                                    | El frontend la pasa a mayúsculas al escribir. **Pendiente en backend:** `toUpperCase()` en los esquemas del verify y del POST.                                       |
| Un reintento con la misma clave tras un 422 devuelve el tracking anterior                                   | Solo pasa si el 422 llega tras un 201 previo con esa clave, y la clave se vacía tras un 201. Cualquier edición tras un 422 también la vacía.                         |
| El rate limit es por instancia del servidor                                                                 | Informativo. Con varias instancias, el límite efectivo es mayor. No afecta al frontend.                                                                              |

## What is **not** in this spec

- Cambios en el panel `/incidents` (SPEC 11).
- Reintento automático, compresión de fotos y conversión de HEIC.
- Forzar enteros según el tipo de producto.
- Página pública de seguimiento por `trackingNumber`.
- Lectura del QR o prerrelleno de serie y número.
- Tests automatizados.
