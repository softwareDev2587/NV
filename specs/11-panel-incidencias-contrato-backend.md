# SPEC 11 — Panel de incidencias: alinear con el contrato final de backend

> **Status:** aprobado
> **Depends on:** SPEC 02, SPEC 03, SPEC 04, SPEC 10
> **Date:** 2026-11-05
> **Objective:** Adaptar el listado y el detalle de `/incidents` al contrato real de backend (cliente con campos nulos, serie de albarán, emails múltiples, fotos HEIC, unidades decimales y códigos `error.nyv.common.*`).

## Why this spec exists

Las rutas, la paginación, los filtros, los estados y el `PUT` de estado del contrato final (`claims-frontend-api.md`, §5) coinciden con lo implementado en las SPEC 02, 03 y 04. Lo que cambia son los datos y los errores:

- `client.name`, `businessName`, `cif`, `email` y `phone` **pueden llegar a `null`**: son los datos actuales de la ficha ERP.
- El detalle trae **`deliveryNoteSeries`**, y el albarán se muestra como `PS26 / 3074`.
- **`client.email` puede contener varias direcciones separadas por `;`**. Hoy se genera un único `mailto:` roto.
- Las **fotos HEIC/HEIF no se ven** fuera de Safari. Backend pide una alternativa de descarga.
- **`product.affectedUnits` puede tener decimales.** La pluralización actual de vue-i18n diría «0,5 unidad».
- Los nombres y referencias del ERP llegan con **espacios al final**.
- **401, 403 y 400 llegan como `error.nyv.common.unauthorized`, `forbidden` y `bad_request`.** El panel antepone `claims.incidents.errors.` a todo código, así que la clave no existe y el toast muestra el código. Un error sin `errorCode` (red) pinta un toast vacío.

La SPEC 10 ya pone `useClaimMocks` a `false` y amplía el contrato común de error. Esta spec deja el panel robusto frente a los datos reales.

## Scope

**In:**

- **DTO y dominio:**
  - Cliente con campos nulos.
  - `deliveryNoteSeries` en el detalle.
  - `client.emails: string[]` calculado en el mapper: `email` partido por `;`, cada parte recortada y sin vacíos. `null` da `[]`.
  - `trim()` de `product.name` y `product.reference`.
- **Listado** (`IncidentsTable.vue`):
  - `name`, `businessName` y `cif` nulos se pintan como `-`, igual que ya se hace con `phone`.
  - El avatar usa `name ?? businessName ?? ''` como `alt`.
- **Detalle — resumen** (`IncidentDetailSummary.vue`): la celda «N.º de albarán» muestra `{deliveryNoteSeries} / {deliveryNoteNumber}`.
- **Detalle — producto** (`IncidentDetailProduct.vue`):
  - Cantidad formateada con `formatNumber` de la SPEC 10 (`2,5`).
  - Singular solo si vale exactamente `1` («1 unidad», «0,5 unidades», «2,5 unidades»).
- **Detalle — cliente** (`IncidentDetailClientCard.vue`):
  - Los nulos se pintan como `-`.
  - Un enlace `mailto:` por dirección de `emails`, uno debajo de otro. Si no hay ninguna, `-`.
  - Avatar con el mismo fallback que la tabla.
- **Detalle — descripción** (`IncidentDetailInfo.vue`): los párrafos conservan los saltos de línea simples (`whitespace-pre-line`). Se sigue sin interpretar HTML (interpolación `{{ }}`).
- **Detalle — fotos** (`IncidentDetailInfo.vue` e `IncidentPhotosModal.vue`):
  - Si una imagen falla al cargar (`@error`), su miniatura y su vista en el modal se sustituyen por un recuadro con icono `i-lucide-image-off`, el texto «Vista previa no disponible» y un enlace «Descargar» (`href=url`, `target="_blank"`, `download=filename`).
  - Se mantienen el nombre y el peso.
- **Errores** (nuevo `ui/composables/useIncidentErrorToast.ts`, usado por `useIncidents` y `useIncidentDetail`):
  - Con `errorCode`:
    - Si existe `claims.incidents.errors.<code>`, se usa esa clave.
    - Si no, el código tal cual. Así `error.nyv.common.*` se resuelve con las traducciones de `shared.es.ts`.
  - Sin `errorCode`: `claims.incidents.errors.generic`, «No hemos podido completar la operación. Inténtalo de nuevo.».
  - `INCIDENT_NOT_FOUND` pasa a «La incidencia no existe o ha sido eliminada.».
- **Mock** (`incidentMock.ts`): la semilla se actualiza para reproducir los casos nuevos (ver Data model).
- **Documentación:** reescribir `docs/claims-incidents-endpoints.md` y las partes privadas de `docs/claims-flujo-funcional.md` (ver el paso 7 del plan).
- Verificación con el MCP de Playwright contra el backend real y contra los mocks, con un usuario admin y otro comercial, en claro y oscuro.

**Out of scope (for future specs):**

- Cambiar las etiquetas de estado a las sugeridas por backend («En curso»): se mantiene «En trámite».
- Mostrar en el panel el `trackingNumber` o agrupar incidencias por reclamación.
- Historial de estados, notificaciones y control de concurrencia entre admins.
- Ocultar el menú a `coordinator`/`read_only`: el middleware de rol ya limita a `admin` y `commercial`.
- Convertir HEIC a JPEG para previsualizarlo.
- Filtros nuevos en el listado.
- Tests automatizados.

## Data model

```ts
// infra/dto/IncidentDto.ts
type IncidentClientDto = {
  idClient: number
  name: string | null
  businessName: string | null
  cif: string | null
  phone: string | null
}

// infra/dto/IncidentDetailDto.ts
type IncidentDetailDto = {
  id: string // UUID
  incidentNumber: string // INC-2026-0001
  deliveryNoteSeries: string // nuevo
  deliveryNoteNumber: string
  createdAt: string
  status: IncidentStatusDto
  product: { name: string; reference: string; affectedUnits: number } // affectedUnits con decimales
  incidentReason: string
  description: string
  photos: IncidentPhotoDto[]
  client: {
    idClient: number
    name: string | null
    businessName: string | null
    cif: string | null
    email: string | null // puede contener varias direcciones separadas por ';'
    phone: string | null
  }
}

// domain/IncidentDetail.ts
type IncidentDetail = {
  // ...igual que hoy, más:
  deliveryNoteSeries: string
  product: { name: string; reference: string; affectedUnits: number } // name y reference con trim()
  client: {
    idClient: number
    name: string | null
    businessName: string | null
    cif: string | null
    emails: string[] // sustituye a email
    phone: string | null
  }
}
```

i18n nuevo o modificado en `claims.incidents.*`:

| Clave                          | Texto                                                       |
| ------------------------------ | ----------------------------------------------------------- |
| `errors.INCIDENT_NOT_FOUND`    | La incidencia no existe o ha sido eliminada.                |
| `errors.generic`               | No hemos podido completar la operación. Inténtalo de nuevo. |
| `detail.info.photoUnavailable` | Vista previa no disponible                                  |
| `detail.info.downloadPhoto`    | Descargar                                                   |

Semilla del mock (`incidentMock.ts`):

- `deliveryNoteSeries: 'PS26'` y `deliveryNoteNumber` solo con dígitos en todo el detalle.
- Un cliente con `businessName: null`, `cif: null` y `email: null`.
- Un cliente con `email: 'pedidos@example.com; compras@example.com'`.
- Una incidencia con `affectedUnits: 2.5` y otra con `0.5`.
- Una incidencia con una foto `IMG_0001.HEIC` cuya `url` no carga, para ver el recuadro alternativo.
- Se mantienen el `999` → `INCIDENT_NOT_FOUND` y el `PUT` inválido → `INCIDENT_INVALID_STATUS`.

## Implementation plan

1. **DTO, dominio y mock:**
   - Tipos nulos, `deliveryNoteSeries`, `emails` y `trim()` en `buildIncidentDetail`.
   - Semilla del mock actualizada.
   - Ajustes mínimos de tipos en los componentes para que compile.
   - Comprobación: `pnpm lint` sin errores, y el listado y el detalle cargan con mocks.
2. **Errores:**
   - `useIncidentErrorToast` y su uso en `useIncidents` y `useIncidentDetail`.
   - Claves `generic` e `INCIDENT_NOT_FOUND`.
   - Comprobación: `/incidents/999` muestra «La incidencia no existe o ha sido eliminada.».
3. **Listado con nulos:**
   - `-` en las celdas nulas y fallback del avatar.
   - Comprobación: la fila del cliente sin razón social ni CIF muestra `-` en ambas columnas.
4. **Detalle — resumen, producto y descripción:**
   - Serie / número en el resumen.
   - `formatNumber` y plural en el producto.
   - `whitespace-pre-line` en la descripción.
   - Comprobación: la incidencia con `2.5` muestra «2,5 unidades» y el resumen muestra «PS26 / …».
5. **Detalle — cliente:**
   - Nulos con `-`.
   - Un `mailto:` por email.
   - Comprobación: el cliente con dos emails muestra dos enlaces y el cliente sin email muestra `-`.
6. **Fotos con alternativa:**
   - Estado de fotos fallidas por `photo.id` en la rejilla y en el modal.
   - Recuadro con «Vista previa no disponible» y «Descargar».
   - Comprobación: la foto `IMG_0001.HEIC` del mock muestra el recuadro en la rejilla y en el modal, y la navegación con las flechas sigue funcionando.
7. **Documentación:**
   - Reescribir `docs/claims-incidents-endpoints.md` con el contrato final en su formato actual:
     - UUID.
     - Roles, con `coordinator` y `read_only` en 403.
     - `limit` de 1 a 100 y 400 `error.nyv.common.bad_request` con `errors`.
     - `%` y `_` se buscan de forma literal.
     - Cliente con nulos y datos actuales del ERP.
     - `deliveryNoteSeries`.
     - Email con `;`.
     - Fotos con URL pública de S3 y alternativa HEIC.
     - Códigos `error.nyv.common.*`.
     - Semilla nueva del mock.
   - Actualizar en `docs/claims-flujo-funcional.md`:
     - Actores y roles (§3).
     - Panel privado (§6.1, §6.2 y §6.3).
     - Errores del panel (§9).
     - Cerrar las preguntas abiertas 2, 3, 8 y 9 (§13).
     - Ficheros fuente (anexo D).
   - Comprobación: ningún documento menciona ya `UNAUTHORIZED`/`FORBIDDEN` como códigos del panel ni da el email como dirección única.
8. **Verificación MCP contra el backend real:**
   - Como admin: listado, filtros, detalle con foto real de S3 y cambio de estado.
   - Como comercial: lectura sin controles de estado.

## Acceptance criteria

- [ ] Con un cliente con `businessName`, `cif` o `name` a `null`, la celda correspondiente del listado muestra `-` y la consola no muestra errores.
- [ ] La celda «N.º de albarán» del detalle muestra `PS26 / 3074` (serie / número).
- [ ] Una incidencia con `affectedUnits: 2.5` muestra «2,5 unidades», una con `0.5` muestra «0,5 unidades» y una con `1` muestra «1 unidad».
- [ ] El nombre y la referencia del producto se muestran sin los espacios finales del ERP.
- [ ] Un cliente con `email: 'a@x.com; b@y.com'` muestra dos enlaces `mailto:a@x.com` y `mailto:b@y.com`.
- [ ] Un cliente con `email: null` muestra `-`.
- [ ] Los nulos del cliente (nombre comercial, razón social, CIF y teléfono) se muestran como `-` en la card de detalle.
- [ ] Una descripción con saltos de línea simples los conserva al mostrarse, y un texto con `<b>` se pinta literal, sin interpretarse.
- [ ] Una foto que no carga muestra en la rejilla y en el modal «Vista previa no disponible» y un enlace «Descargar» que abre la URL. El nombre y el peso siguen visibles.
- [ ] Las fotos JPEG reales de S3 se ven en miniatura y en el modal.
- [ ] `/incidents/999` (mock) o un UUID inexistente (backend) muestra el toast «La incidencia no existe o ha sido eliminada.» y vuelve al listado.
- [ ] Un 403 `error.nyv.common.forbidden` muestra «No tienes permisos para realizar esta acción.», no la clave.
- [ ] Un error sin `errorCode` muestra «No hemos podido completar la operación. Inténtalo de nuevo.», no un toast vacío.
- [ ] Como admin, cambiar el estado contra el backend real actualiza el tag y muestra «Estado actualizado». Al volver al listado, la fila tiene el nuevo estado.
- [ ] Como comercial, el detalle no muestra el select ni el botón «Guardar estado».
- [ ] La búsqueda `client` y el filtro `status` contra el backend real devuelven los resultados filtrados y vuelven a la página 1.
- [ ] `docs/claims-incidents-endpoints.md` documenta los nulos, `deliveryNoteSeries`, el email con `;`, los códigos `error.nyv.common.*`, el `limit` máximo de 100 y las URL públicas de las fotos.
- [ ] `docs/claims-flujo-funcional.md` tiene cerradas las preguntas 2, 3, 8 y 9 de §13, y §6 y §9 describen el comportamiento nuevo.
- [ ] Claro y oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** `emails: string[]` calculado en el mapper de dominio. La UI no parsea, y el patrón DDD del proyecto pone las transformaciones en `build*`.
- **No:** mostrar el email como texto plano sin enlaces. Se perdería el `mailto:` que ya teníamos.
- **Sí:** helper `useIncidentErrorToast` compartido por listado y detalle. Elimina la duplicación actual de `showIncidentError` y corrige los códigos `error.nyv.common.*` en un único sitio.
- **No:** traducir los `error.nyv.common.*` dentro de `claims.incidents.errors`. Ya existen en `shared.es.ts`, y backend avisa de que estos códigos pueden cambiar.
- **Sí:** alternativa genérica ante cualquier imagen que falle, no solo ante las HEIC. Cubre también URL caídas, sin detectar el formato.
- **Sí:** singular solo con `affectedUnits === 1`. En español, «0,5 unidades» es la forma correcta, y la regla por defecto de vue-i18n no lo resuelve.
- **Sí:** se mantiene «En trámite» como etiqueta de `in_progress`. Está validada con diseño.
- **Sí:** esta spec depende de la SPEC 10, porque reutiliza `formatNumber`, el contrato común de error ampliado y el flag de mocks a `false`.

## Risks

| Risk                                                                                                           | Mitigation                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Las URL de fotos de S3 son públicas y no caducan (confirmado por backend; mismas condiciones que los avatares) | Las rutas llevan tres UUID y no se pueden adivinar, pero cualquiera con el enlace ve la foto. **Pendiente de producto:** aceptarlo o pasar a URL firmadas. Backend guarda `storage_key`, así que el cambio no requiere migración, y el frontend no cambia en ningún caso. |
| `download` se ignora en URL de otro origen (S3)                                                                | `target="_blank"`: el navegador abre o descarga la imagen. Se acepta.                                                                                                                                                                                                     |
| Backend cambia `error.nyv.common.*` a `UNAUTHORIZED`/`FORBIDDEN`                                               | El helper usa el código tal cual si no hay traducción específica. Ese día bastaría con añadir dos claves a `claims.incidents.errors`.                                                                                                                                     |
| Dos admins cambian el mismo estado a la vez                                                                    | Gana el último (comportamiento de backend). Fuera de alcance.                                                                                                                                                                                                             |
| El teléfono del ERP trae formatos raros (varios números, extensiones)                                          | Se mantiene el `tel:` con los caracteres no numéricos filtrados. Si aparecen casos reales, se tratan como los emails en otra spec.                                                                                                                                        |

## What is **not** in this spec

- Cambios en el flujo público `/claims` (SPEC 10).
- Etiquetas de estado de backend, historial, notificaciones y concurrencia.
- Agrupar incidencias por reclamación o mostrar el `trackingNumber`.
- Conversión de HEIC.
- Tests automatizados.
