# SPEC 12 — Comentarios internos en el detalle de incidencia

> **Status:** aprobado
> **Depends on:** SPEC 03, SPEC 11
> **Date:** 2026-11-05
> **Objective:** Añadir al detalle `/incidents/[id]` una zona de comentarios internos (crear, editar y borrar los propios, solo admin) y reorganizar la vista con las fotos en una columna de miniaturas junto a los comentarios.

## Why this spec exists

Hoy el gestor solo puede cambiar el estado de una incidencia. No hay dónde dejar constancia de lo que se ha hecho («Ya está tramitada la devolución», «Hablamos con el cliente para avisarle de que la devolución está en marcha»). La SPEC 03 dejó los comentarios internos fuera de alcance; esta spec los incorpora.

Las fotos ocupan hoy todo el ancho de la columna principal y empujan hacia abajo cualquier contenido nuevo. Al pasarlas a miniaturas se libera espacio para colocar los comentarios al lado.

## Scope

**In:**

- **Contrato de backend** (el frontend lo consume; se documenta para el equipo de backend):
  - `GET /claims/incidents/{id}` y `PUT /claims/incidents/{id}/status` devuelven `comments: IncidentCommentDto[]` dentro del detalle.
  - Tres endpoints nuevos de escritura: `POST`, `PUT` y `DELETE` sobre `/claims/incidents/{id}/comments[/{commentId}]`.
  - El autor nunca viaja en el body: backend lo toma del token.
- **DTO, command y dominio:**
  - `IncidentCommentDto`, `IncidentDetailDto.comments`.
  - Commands `CreateIncidentCommentCommand` y `UpdateIncidentCommentCommand`.
  - Tipo de dominio `IncidentComment` y `IncidentDetail.comments`.
- **Repositorio y mock:** `createIncidentComment`, `updateIncidentComment` y `deleteIncidentComment`, con la semilla del mock ampliada con comentarios.
- **Composable** (`useIncidentDetail`): `addComment`, `updateComment`, `deleteComment`, `savingComment`, `canComment` (= admin) y `currentUserId`.
- **Layout del detalle:**
  - Las fotos salen de `IncidentDetailInfo.vue` a un componente nuevo `IncidentDetailPhotos.vue`, en una columna de miniaturas de ~96 px con nombre y peso al lado.
  - Debajo de «Información de la incidencia» se coloca una rejilla de dos columnas: fotos a la izquierda y comentarios a la derecha. En móvil se apilan. Sin fotos, los comentarios ocupan todo el ancho.
  - Pulsar una miniatura abre el modal actual (`IncidentPhotosModal`) sin cambios. El recuadro alternativo de fotos fallidas (`IncidentPhotoFallback`) se adapta al tamaño de miniatura.
- **Zona de comentarios** (`IncidentDetailComments.vue`):
  - Título «Comentarios (N)».
  - Formulario arriba (solo admin): textarea, contador `n/1000` y botón «Añadir comentario».
  - Lista con autor, fecha y hora, texto con saltos de línea y etiqueta «editado» si hay `updatedAt`.
  - En los comentarios propios, acciones «Editar» (edición en línea, con «Guardar» y «Cancelar») y «Eliminar» (con modal de confirmación).
  - Estado vacío «Todavía no hay comentarios.».
  - El comercial ve la lista en modo lectura, sin formulario ni acciones.
- **Validación** con `zod`: texto recortado, de 1 a 1000 caracteres.
- **Errores:** reutilizan `useIncidentErrorToast`, con claves nuevas para los códigos de comentario.
- **i18n** `claims.incidents.detail.comments.*` y `claims.incidents.errors.*` en `claims.es.ts`.
- **Documentación** (ver el paso 6 del plan): `docs/claims-incidents-endpoints.md` y `docs/claims-flujo-funcional.md`.
- Verificación con el MCP de Playwright con mocks, con un usuario admin y otro comercial, en claro y oscuro, y contra el backend real cuando exponga los endpoints.

**Out of scope (for future specs):**

- Adjuntar archivos o menciones en los comentarios.
- Historial de ediciones: solo se guarda `updatedAt`, no las versiones anteriores.
- Notificaciones al cliente o a otros gestores por un comentario nuevo.
- Mostrar comentarios en el listado `/incidents` (contador, última anotación…).
- Borrado o edición de comentarios ajenos, ni siquiera por admin.
- Paginación de comentarios: llegan todos dentro del detalle.
- Actualización en tiempo real entre dos gestores: se ve el cambio al recargar o al hacer cualquier acción.
- Tests automatizados.

## Data model

```ts
// infra/dto/IncidentDetailDto.ts
export type IncidentCommentDto = {
  id: string // UUID
  text: string
  createdAt: string // ISO 8601 UTC
  updatedAt: string | null // null si nunca se editó
  author: {
    id: string // UUID del usuario (el mismo que devuelve el perfil de sesión)
    name: string // nombre completo
  }
}

export type IncidentDetailDto = {
  // ...igual que hoy, más:
  comments: IncidentCommentDto[] // más recientes primero; puede ser []
}

// infra/command/CreateIncidentCommentCommand.ts
export type CreateIncidentCommentCommand = { text: string }

// infra/command/UpdateIncidentCommentCommand.ts
export type UpdateIncidentCommentCommand = { text: string }

// domain/IncidentComment.ts
export type IncidentComment = {
  id: string
  text: string // con trim()
  createdAt: string
  updatedAt: string | null
  edited: boolean // updatedAt !== null
  author: { id: string; name: string }
}

// domain/IncidentDetail.ts
export type IncidentDetail = {
  // ...igual que hoy, más:
  comments: IncidentComment[]
}

// infra/claimsApiPaths.ts
incidentComments: (id: string) => `/claims/incidents/${id}/comments`,
incidentComment: (id: string, commentId: string) => `/claims/incidents/${id}/comments/${commentId}`
```

Endpoints nuevos (todos devuelven el **detalle completo actualizado**, igual que `PUT /status`; el `DELETE` responde `200` con el detalle, no `204`):

| Método   | Ruta                                          | Body       | Quién                  | Errores                                                                                                  |
| -------- | --------------------------------------------- | ---------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `POST`   | `/claims/incidents/{id}/comments`             | `{ text }` | `admin`                | `400 INCIDENT_COMMENT_INVALID`, `401`, `403`, `404 INCIDENT_NOT_FOUND`                                   |
| `PUT`    | `/claims/incidents/{id}/comments/{commentId}` | `{ text }` | `admin`, solo el autor | `400 INCIDENT_COMMENT_INVALID`, `401`, `403`, `404 INCIDENT_NOT_FOUND`, `404 INCIDENT_COMMENT_NOT_FOUND` |
| `DELETE` | `/claims/incidents/{id}/comments/{commentId}` | —          | `admin`, solo el autor | `401`, `403`, `404 INCIDENT_NOT_FOUND`, `404 INCIDENT_COMMENT_NOT_FOUND`                                 |

`INCIDENT_COMMENT_INVALID` cubre texto ausente, vacío tras `trim()` o de más de 1000 caracteres. Un admin que no es el autor recibe `403 error.nyv.common.forbidden`.

i18n nuevo en `claims.incidents.*`:

| Clave                               | Texto                                                |
| ----------------------------------- | ---------------------------------------------------- |
| `detail.comments.title`             | Comentarios ({count})                                |
| `detail.comments.placeholder`       | Escribe una anotación interna sobre esta incidencia… |
| `detail.comments.add`               | Añadir comentario                                    |
| `detail.comments.empty`             | Todavía no hay comentarios.                          |
| `detail.comments.edited`            | editado                                              |
| `detail.comments.edit`              | Editar                                               |
| `detail.comments.save`              | Guardar                                              |
| `detail.comments.cancel`            | Cancelar                                             |
| `detail.comments.delete`            | Eliminar                                             |
| `detail.comments.deleteTitle`       | Eliminar comentario                                  |
| `detail.comments.deleteConfirm`     | Esta acción no se puede deshacer.                    |
| `detail.comments.counter`           | {count}/1000                                         |
| `detail.comments.added`             | Comentario añadido                                   |
| `detail.comments.updated`           | Comentario actualizado                               |
| `detail.comments.deleted`           | Comentario eliminado                                 |
| `detail.comments.errors.required`   | Escribe un comentario.                               |
| `detail.comments.errors.tooLong`    | El comentario no puede superar los 1000 caracteres.  |
| `errors.INCIDENT_COMMENT_INVALID`   | El comentario no es válido.                          |
| `errors.INCIDENT_COMMENT_NOT_FOUND` | El comentario no existe o ha sido eliminado.         |

Semilla del mock (`incidentMock.ts`):

- Una incidencia con 3 comentarios: uno del usuario de sesión, otro de otro gestor y uno editado (`updatedAt` informado).
- Una incidencia con `comments: []` para ver el estado vacío.
- El resto, con 0 o 1 comentarios ajenos.
- `POST`, `PUT` y `DELETE` mutan la semilla en memoria, con el usuario de sesión como autor. Un `PUT`/`DELETE` sobre un comentario ajeno lanza `403 error.nyv.common.forbidden`, y sobre un `commentId` inexistente, `404 INCIDENT_COMMENT_NOT_FOUND`.

## Implementation plan

1. **DTO, command, dominio, repositorio y mock:**
   - `IncidentCommentDto`, commands, `IncidentComment` con `buildIncidentComment` (`trim()` del texto y `edited`), `comments` en `IncidentDetail` y rutas nuevas.
   - Tres métodos en `incidentRepository`, con el mismo patrón mock/HTTP que `updateIncidentStatus`.
   - Mock con la semilla y las mutaciones.
   - Comprobación: `pnpm lint` sin errores, y el detalle carga con mocks con el array `comments` mapeado (visible en las Vue devtools o con un `console.log` temporal).
2. **Composable:**
   - `addComment`, `updateComment`, `deleteComment`, `savingComment`, `canComment` y `currentUserId`. Cada mutación sustituye `incident.value` por el detalle devuelto y devuelve `boolean`. Los errores van por `showIncidentError`.
   - Claves de error nuevas en `claims.es.ts`.
   - Comprobación: `pnpm lint` sin errores y la vista sigue funcionando igual que antes.
3. **Fotos en columna de miniaturas y nuevo layout:**
   - Crear `IncidentDetailPhotos.vue` con las miniaturas, el estado de fotos fallidas y la apertura del modal. Retirar las fotos de `IncidentDetailInfo.vue`.
   - Adaptar `IncidentPhotoFallback.vue` al tamaño de miniatura.
   - En `[id].vue`, rejilla inferior de dos columnas con las fotos a la izquierda y un hueco para los comentarios.
   - Comprobación: las miniaturas se ven en columna con nombre y peso, el modal abre y navega igual que antes, y la foto `IMG_0001.HEIC` del mock muestra el recuadro alternativo en miniatura y en el modal.
4. **Zona de comentarios:**
   - `IncidentDetailComments.vue` con formulario, lista, edición en línea, modal de confirmación de borrado y estado vacío.
   - Visibilidad por rol y por autor (`canComment` y `author.id === currentUserId`), validación con `zod` y toasts de éxito.
   - Textos de `detail.comments.*` en `claims.es.ts`.
   - Comprobación: un admin añade, edita y borra su comentario con mocks. Los ajenos no muestran acciones. Un comercial no ve formulario ni acciones.
5. **Responsive y tema:**
   - Ajustes de la rejilla en móvil (fotos y comentarios apilados) y de la lista de comentarios en claro y oscuro.
   - Comprobación visual con el MCP de Playwright en 375 px y 1280 px.
6. **Documentación:**
   - `docs/claims-incidents-endpoints.md`:
     - Introducción (de «tres endpoints» a «seis»).
     - §2: códigos `INCIDENT_COMMENT_INVALID` e `INCIDENT_COMMENT_NOT_FOUND`.
     - §3: filas de roles de los endpoints nuevos y la regla «solo el autor».
     - §6 y §7: `comments` en el detalle y en la respuesta del `PUT /status`.
     - Nuevas subsecciones 7.1 (`POST`), 7.2 (`PUT`) y 7.3 (`DELETE`) con body, respuesta, errores y `curl`.
     - §8: semilla del mock con comentarios.
     - §9: tipos TypeScript nuevos.
   - `docs/claims-flujo-funcional.md`:
     - §2 glosario: «Comentario interno».
     - §3 roles: el admin escribe, solo edita o borra los suyos, y el comercial lee.
     - §6.2: nuevo layout (fotos en miniatura y comentarios).
     - Nueva §6.4 «Comentarios internos» con el comportamiento completo.
     - §9 errores del panel: los dos códigos nuevos.
     - §13 preguntas abiertas: nueva pregunta sobre la confirmación de backend de los códigos, el orden y el `author.id`.
     - Anexo D: ficheros fuente y mapa spec → secciones.
   - Comprobación: ningún documento dice ya «tres endpoints» ni que los comentarios están fuera de alcance, y los dos documentos describen la misma regla de permisos.
7. **Verificación MCP:**
   - Con mocks: flujo completo como admin y como comercial, en claro y oscuro, sin errores de consola.
   - Contra el backend real, cuando exponga los endpoints: crear, editar y borrar, y que el `PUT /status` conserve `comments` en la respuesta.

## Acceptance criteria

- [ ] `GET /claims/incidents/{id}` y `PUT /claims/incidents/{id}/status` devuelven `comments` y la UI los muestra, de más reciente a más antiguo.
- [ ] Tras cambiar el estado, la lista de comentarios sigue visible (la respuesta del `PUT` trae `comments`).
- [ ] Un admin escribe un comentario de 1 a 1000 caracteres, pulsa «Añadir comentario» y aparece arriba de la lista con su nombre, la fecha y la hora, y el toast «Comentario añadido». El textarea queda vacío.
- [ ] Con el textarea vacío o solo con espacios, no se llama al endpoint y se muestra «Escribe un comentario.». Con más de 1000 caracteres, se muestra «El comentario no puede superar los 1000 caracteres.» y el contador `n/1000` refleja la longitud.
- [ ] Un admin ve «Editar» y «Eliminar» solo en los comentarios donde `author.id` es el suyo, y no los ve en los de otros.
- [ ] Al editar un comentario propio y guardar, el texto cambia, aparece la etiqueta «editado» y el toast «Comentario actualizado». «Cancelar» descarta el cambio sin llamar al endpoint.
- [ ] «Eliminar» abre un modal de confirmación. Al confirmar, el comentario desaparece y se muestra «Comentario eliminado». Al cancelar, no cambia nada.
- [ ] Un comercial ve la lista y los comentarios, pero no el formulario ni las acciones de editar o eliminar.
- [ ] Una incidencia sin comentarios muestra «Todavía no hay comentarios.» (y el formulario, si es admin).
- [ ] Los saltos de línea de un comentario se conservan al mostrarse, y un texto con `<b>` se pinta literal, sin interpretarse.
- [ ] Un `403 error.nyv.common.forbidden` al editar o borrar un comentario ajeno muestra «No tienes permisos para realizar esta acción.», y un `INCIDENT_COMMENT_NOT_FOUND` muestra «El comentario no existe o ha sido eliminado.». En ambos casos la lista no cambia.
- [ ] Las fotos se ven como miniaturas de ~96 px apiladas en columna, con nombre y peso, a la izquierda de los comentarios en escritorio. En móvil (375 px) quedan apiladas sobre los comentarios y no hay scroll horizontal.
- [ ] Pulsar una miniatura abre el modal «Imagen adjunta» con contador, flechas y teclado como antes.
- [ ] Una foto que no carga muestra el recuadro «Vista previa no disponible» y «Descargar» en la miniatura y en el modal.
- [ ] Una incidencia sin fotos muestra los comentarios a todo el ancho de la zona.
- [ ] `docs/claims-incidents-endpoints.md` documenta los tres endpoints nuevos, `comments` en el detalle y en el `PUT /status`, los códigos nuevos, los roles y los tipos.
- [ ] `docs/claims-flujo-funcional.md` describe el layout nuevo y los comentarios (§2, §3, §6.2, §6.4, §9, §13 y anexo D), con los permisos coherentes con el otro documento.
- [ ] Claro y oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** endpoint nuevo `POST /comments` independiente del cambio de estado. Permite anotar sin tocar el estado («Hablamos con el cliente…») y evita que `PUT /status` mezcle dos responsabilidades. El `PUT /status` y el `GET` solo **devuelven** `comments`, que es lo que pidió el equipo.
- **No:** comentario opcional dentro del `PUT /status`. Obligaría a guardar un estado para dejar una nota.
- **Sí:** las tres mutaciones de comentarios devuelven el detalle completo, igual que `PUT /status`. La UI reemplaza `incident` y no mantiene un estado de comentarios aparte.
- **Sí:** autor tomado del login (token), no del body. Evita suplantaciones y el frontend solo compara `author.id` con el usuario de sesión para decidir qué acciones mostrar. La comprobación real la hace backend con el `403`.
- **Sí:** solo admin escribe, y solo el autor edita o borra lo suyo. Mismo criterio que el cambio de estado, y deja trazabilidad de quién anotó qué.
- **No:** que un admin edite o borre comentarios de otros. Se descartó por trazabilidad (SPEC out of scope).
- **Sí:** `updatedAt` y etiqueta «editado», sin historial de versiones. Un comentario editado no puede pasar por original, pero el coste de guardar versiones no se justifica.
- **Sí:** máximo 1000 caracteres, validado en cliente con `zod` y en backend con `INCIDENT_COMMENT_INVALID`.
- **Sí:** orden de más reciente a más antiguo, enviado por backend (`createdAt` desc). El frontend no reordena. Es una suposición pendiente de confirmar con backend (ver Risks).
- **Sí:** `IncidentDetailPhotos.vue` y `IncidentDetailComments.vue` como componentes separados. `IncidentDetailInfo.vue` se queda con motivo y descripción, y la nueva rejilla vive en la página.
- **Sí:** el modal de fotos se mantiene intacto. Solo cambia cómo se lanzan las miniaturas.
- **Sí:** edición en línea y no en modal. Para un texto corto de una sola caja es lo más directo.
- **Sí:** proponer a backend los códigos `INCIDENT_COMMENT_INVALID` e `INCIDENT_COMMENT_NOT_FOUND` en el documento de contrato. Siguen el patrón de `INCIDENT_INVALID_STATUS` e `INCIDENT_NOT_FOUND`, pero aún no están acordados.

## Risks

| Risk                                                                                                                             | Mitigation                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend no tiene aún los endpoints ni `comments`; su forma real puede diferir (códigos, `204` en el `DELETE`, orden de la lista) | El contrato queda documentado en el paso 6 para entregárselo. Hasta entonces se trabaja con mocks (`useClaimMocks`). Si cambia, solo se tocan DTO, repositorio y mock. |
| `author.id` del comentario puede no coincidir con `user.id` de la sesión (otro identificador o tipo)                             | Se verifica en el paso 7 contra el backend real. Si difiere, se pide a backend un campo `isOwn` o `canEdit` por comentario, y la UI deja de comparar ids.              |
| Dos gestores editan o borran a la vez: se actualiza con el detalle devuelto, que incluye los cambios del otro                    | Se acepta. Gana el último, y un comentario borrado entre medias da `INCIDENT_COMMENT_NOT_FOUND` con toast.                                                             |
| El borrado es irreversible                                                                                                       | Modal de confirmación antes de llamar al endpoint.                                                                                                                     |
| La columna de miniaturas puede quedar corta con muchas fotos (hasta 3 por producto) frente a una lista larga de comentarios      | Aceptado: el máximo son 3 fotos de ~96 px, y los comentarios crecen en vertical sin scroll interno.                                                                    |

## What is **not** in this spec

- Adjuntos, menciones o notificaciones asociados a los comentarios.
- Historial de versiones de un comentario.
- Comentarios en el flujo público `/claims` o visibles para el cliente.
- Contador o último comentario en el listado de incidencias.
- Edición o borrado de comentarios ajenos.
- Tests automatizados.
