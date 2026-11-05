# Comentarios internos de incidencias — cambios de contrato para backend

Documento para el equipo de backend. Resume **qué cambia** en el panel privado de incidencias (`/incidents/[id]`) y **qué endpoints hay que implementar o modificar** para soportar los comentarios internos que dejan los gestores («Ya está tramitada la devolución», «Hablamos con el cliente para avisarle de que ya está en marcha la devolución»…).

> Contexto completo y contrato vigente del panel: [`claims-incidents-endpoints.md`](./claims-incidents-endpoints.md) (secciones 6, 7, 7.1, 7.2 y 7.3) y [`claims-flujo-funcional.md`](./claims-flujo-funcional.md) (§6.4). Spec del frontend: `specs/12-comentarios-detalle-incidencia.md`.

> Estado: el frontend está implementado contra **mocks** (`NUXT_PUBLIC_USE_CLAIM_MOCKS=true`). Con el backend real, la zona de comentarios no funcionará hasta que existan estos cambios.

---

## 1. Resumen de cambios

| #   | Endpoint                                             | Cambio                                                              |
| --- | ---------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | `GET /claims/incidents/{id}`                         | **Modificado:** la respuesta añade `comments: IncidentCommentDto[]` |
| 2   | `PUT /claims/incidents/{id}/status`                  | **Modificado:** la respuesta (detalle completo) añade `comments`    |
| 3   | `POST /claims/incidents/{id}/comments`               | **Nuevo:** crea un comentario                                       |
| 4   | `PUT /claims/incidents/{id}/comments/{commentId}`    | **Nuevo:** edita el texto de un comentario (solo su autor)          |
| 5   | `DELETE /claims/incidents/{id}/comments/{commentId}` | **Nuevo:** borra un comentario (solo su autor)                      |

Sin cambios: `GET /claims/incidents` (listado), autenticación, paginación y contrato común de errores.

---

## 2. Reglas generales

- **Autenticación:** `Authorization: Bearer <accessToken>` en todos.
- **Roles:**
  - Lectura de `comments` (en el `GET` de detalle): `admin` y `commercial`.
  - `POST`: solo `admin`.
  - `PUT` y `DELETE`: solo `admin` **y solo el autor del comentario**. Un admin que no es el autor recibe `403`.
  - El comercial lee los comentarios, pero no puede crearlos, editarlos ni borrarlos. `coordinator` y `read_only` reciben `403` en todo el panel.
- **Autor:** lo fija backend a partir del token. **El frontend nunca envía el autor en el body.**
- **Respuesta de las tres mutaciones:** el **detalle completo actualizado** (`IncidentDetailDto`, con `comments`), igual que ya hace `PUT /status`. El `DELETE` responde `200` con el detalle, **no `204`**: el frontend sustituye el detalle entero con la respuesta.
- **Formato:** JSON `camelCase`, fechas ISO 8601 UTC, ids UUID.
- **Errores:** contrato común (`statusCode`, `timestamp`, `path`, `method`, `message`, `errorCode`, `errors?`). Incluir siempre `errorCode`.

---

## 3. Tipos

```ts
type IncidentCommentDto = {
  id: string // UUID
  text: string // 1–1000 caracteres, con saltos de línea
  createdAt: string // ISO 8601 UTC
  updatedAt: string | null // null si nunca se editó; el frontend muestra «editado» si no es null
  author: {
    id: string // UUID del usuario; debe coincidir con el id del perfil de sesión
    name: string // nombre completo
  }
}

type IncidentDetailDto = {
  // ...igual que hoy, más:
  comments: IncidentCommentDto[] // más recientes primero (createdAt desc); puede ser []
}

type CreateIncidentCommentCommand = { text: string } // body del POST
type UpdateIncidentCommentCommand = { text: string } // body del PUT
```

Reglas de `text`: obligatorio, se aplica `trim()` y debe quedar entre **1 y 1000 caracteres**. Se conservan los saltos de línea. El frontend lo pinta como texto plano (no interpreta HTML).

---

## 4. Endpoints modificados

### 4.1 `GET /claims/incidents/{id}`

Sin cambios en la petición. La respuesta `200` añade `comments`:

```json
{
  "id": "0b9c1f4e-7a63-4a49-8d0e-5f2c3a1b9e10",
  "incidentNumber": "INC-2026-0048",
  "deliveryNoteSeries": "PS26",
  "deliveryNoteNumber": "3074",
  "createdAt": "2026-10-10T08:34:00.000Z",
  "status": "in_progress",
  "product": {
    "name": "Aceite de oliva virgen extra 1 L",
    "reference": "AOVE-001",
    "affectedUnits": 2.5
  },
  "incidentReason": "damaged_or_defective",
  "description": "Al recibir el pedido, una de las botellas estaba rota.",
  "photos": [],
  "comments": [
    {
      "id": "6f1d2c3a-5b7e-4c1a-9d2e-1a2b3c4d5e6f",
      "text": "Ya está tramitada la devolución.",
      "createdAt": "2026-10-10T10:20:00.000Z",
      "updatedAt": null,
      "author": { "id": "3c1b8f0e-2d4a-4f6b-8a1c-9e7d5b3a2c10", "name": "Marta Gestora Ruiz" }
    },
    {
      "id": "a2b3c4d5-6e7f-4a1b-8c2d-3e4f5a6b7c8d",
      "text": "Hablamos con el cliente para avisarle de que ya está en marcha la devolución.",
      "createdAt": "2026-10-10T09:05:00.000Z",
      "updatedAt": "2026-10-10T09:12:00.000Z",
      "author": { "id": "3c1b8f0e-2d4a-4f6b-8a1c-9e7d5b3a2c10", "name": "Marta Gestora Ruiz" }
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

- Ordenar `comments` por `createdAt` **descendente**: el frontend **no reordena**.
- Una incidencia sin comentarios devuelve `"comments": []` (nunca `null` ni ausente).

### 4.2 `PUT /claims/incidents/{id}/status`

Petición y errores sin cambios (`{ "status": "pending" | "in_progress" | "rejected" | "closed" }`). La respuesta `200` es el detalle completo, y **ahora debe incluir `comments`**. Si no lo incluyera, la lista de comentarios desaparecería de la pantalla al cambiar el estado.

---

## 5. Endpoints nuevos

### 5.1 `POST /claims/incidents/{id}/comments`

Crea un comentario. Solo `admin`; el autor es el usuario del token.

**Body:**

```json
{ "text": "Ya está tramitada la devolución." }
```

**Respuesta `200 OK` (o `201`):** el detalle completo actualizado, con el comentario nuevo el primero de `comments`.

| HTTP  | `errorCode`                     | Causa                                                |
| ----- | ------------------------------- | ---------------------------------------------------- |
| `400` | `INCIDENT_COMMENT_INVALID`      | `text` ausente, vacío tras `trim()` o de más de 1000 |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida/expirada                 |
| `403` | `error.nyv.common.forbidden`    | Rol distinto de `admin`                              |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese `id`                |

```bash
curl -X POST "${API_BASE}/claims/incidents/${INCIDENT_ID}/comments" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "text": "Ya está tramitada la devolución." }'
```

### 5.2 `PUT /claims/incidents/{id}/comments/{commentId}`

Edita el texto de un comentario. Solo `admin` y **solo su autor**. Backend rellena `updatedAt` con la fecha de la edición.

**Body:**

```json
{ "text": "Devolución tramitada y confirmada con el cliente." }
```

**Respuesta `200 OK`:** el detalle completo actualizado.

| HTTP  | `errorCode`                     | Causa                                                         |
| ----- | ------------------------------- | ------------------------------------------------------------- |
| `400` | `INCIDENT_COMMENT_INVALID`      | `text` ausente, vacío tras `trim()` o de más de 1000          |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida/expirada                          |
| `403` | `error.nyv.common.forbidden`    | Rol distinto de `admin`, o el usuario no es el autor          |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese `id`                         |
| `404` | `INCIDENT_COMMENT_NOT_FOUND`    | No existe un comentario con ese `commentId` en esa incidencia |

```bash
curl -X PUT "${API_BASE}/claims/incidents/${INCIDENT_ID}/comments/${COMMENT_ID}" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d '{ "text": "Devolución tramitada y confirmada con el cliente." }'
```

### 5.3 `DELETE /claims/incidents/{id}/comments/{commentId}`

Borra un comentario. Solo `admin` y **solo su autor**. Sin body.

**Respuesta `200 OK`:** el detalle completo actualizado, sin el comentario borrado (no `204`).

| HTTP  | `errorCode`                     | Causa                                                         |
| ----- | ------------------------------- | ------------------------------------------------------------- |
| `401` | `error.nyv.common.unauthorized` | Sin token o sesión inválida/expirada                          |
| `403` | `error.nyv.common.forbidden`    | Rol distinto de `admin`, o el usuario no es el autor          |
| `404` | `INCIDENT_NOT_FOUND`            | No existe una incidencia con ese `id`                         |
| `404` | `INCIDENT_COMMENT_NOT_FOUND`    | No existe un comentario con ese `commentId` en esa incidencia |

```bash
curl -X DELETE "${API_BASE}/claims/incidents/${INCIDENT_ID}/comments/${COMMENT_ID}" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

---

## 6. Códigos de error nuevos

| `errorCode`                  | HTTP  | Texto que muestra la UI                      |
| ---------------------------- | ----- | -------------------------------------------- |
| `INCIDENT_COMMENT_INVALID`   | `400` | El comentario no es válido.                  |
| `INCIDENT_COMMENT_NOT_FOUND` | `404` | El comentario no existe o ha sido eliminado. |

Los `error.nyv.common.*` (`unauthorized`, `forbidden`, `bad_request`) ya se traducen en el frontend. Cualquier otro `errorCode` se pinta tal cual si no tiene traducción: avisadnos si preferís otros nombres y los cambiamos.

---

## 7. Puntos a confirmar con backend

1. **Códigos de error** `INCIDENT_COMMENT_INVALID` e `INCIDENT_COMMENT_NOT_FOUND` (propuestos por frontend siguiendo el patrón de `INCIDENT_INVALID_STATUS` e `INCIDENT_NOT_FOUND`).
2. **Las tres mutaciones devuelven el detalle completo** (con `comments`), y el `DELETE` responde `200`, no `204`.
3. **Orden:** `comments` por `createdAt` descendente.
4. **`author.id` = id del usuario de sesión** (el que devuelve el perfil). El frontend lo compara para mostrar «Editar» y «Eliminar» solo en los comentarios propios. Si el identificador fuese distinto, habría que añadir un campo `isOwn` (o `canEdit`) a cada comentario y el frontend dejaría de comparar ids.
5. **`403` por no ser autor:** el frontend oculta las acciones, pero la validación definitiva es de backend.
6. **Concurrencia:** si dos admins actúan a la vez, gana el último. Un comentario borrado entre medias responde `404 INCIDENT_COMMENT_NOT_FOUND`.

---

## 8. Fuera de alcance

- Adjuntos o menciones en los comentarios.
- Historial de versiones de un comentario (solo `updatedAt`).
- Notificaciones al cliente o a otros gestores.
- Paginación de comentarios: llegan todos dentro del detalle.
- Editar o borrar comentarios ajenos, incluso siendo admin.
- Cambios en el listado `GET /claims/incidents` (no lleva contador ni último comentario).

---

## 9. Ficheros de referencia en el frontend

- `app/modules/claims/infra/dto/IncidentDetailDto.ts` — DTOs
- `app/modules/claims/infra/command/CreateIncidentCommentCommand.ts` y `UpdateIncidentCommentCommand.ts` — bodies
- `app/modules/claims/infra/claimsApiPaths.ts` — rutas
- `app/modules/claims/infra/incidentRepository.ts` — llamadas HTTP
- `app/modules/claims/infra/mock/incidentMock.ts` — mock con la semilla y los errores reproducibles
