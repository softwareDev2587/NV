# SPEC 17 — Ajustes de UX: login, paginación, filtros, usuarios y dashboard

> **Status:** implementado
> **Depends on:** SPEC 03, SPEC 08, SPEC 15, SPEC 16
> **Date:** 2026-11-08
> **Objective:** Pulir siete puntos de la interfaz: texto del login, pie de tabla con total y salto de página, botón de editar usuario, eliminar el dashboard sin contenido, lupa y «Limpiar filtros» coherentes en las tablas, y avisos del formulario de presupuestos más visibles.

## Decisiones acordadas

| Tema            | Decisión                                                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editar usuario  | Se **arregla**, no se quita: la funcionalidad existe (modal + `PUT /user/:id`) pero el archivo se llama `UsersEditUsermodal.vue` (minúscula) y Nuxt no resuelve `UsersEditUserModal`.        |
| Dashboard `/`   | Se **elimina** la página. `/` redirige a la primera página disponible según rol. El cierre de sesión ya existe en la barra lateral.                                                          |
| Pie de tabla    | Tramo y total de registros destacado + paginador con extremos + selector de registros por página (10/25/50/100) + campo «Ir a [n] página». Rediseñado en la iteración 2 (ver «Iteración 2»). |
| Limpiar filtros | Solo en las 7 tablas paginadas. Maps y modales quedan fuera.                                                                                                                                 |

## Scope

**In:**

### 1. Login: texto del panel de marca

- `auth.es.ts`: `panelTitle` pasa de «Panel de gestión» a «Gestión interna avanzada».
- `layouts/auth.vue`: el `h2` baja un escalón de tamaño (de `text-5xl` a `text-4xl`) porque el texto nuevo es más largo.

### 2. Pie de tabla: total y salto de página

- Nuevo componente compartido `TablePagination.vue` en `app/modules/shared/ui/components/` con:
  - Texto «N registros» (singular «1 registro»).
  - `UPagination` (sin cambios de comportamiento).
  - Campo numérico «Ir a página»: al pulsar Enter (o al salir del campo) salta a esa página; si el valor está fuera de `1..totalPages` se ajusta al límite más cercano; si no es numérico se ignora y se restaura la página actual.
- Props: `page`, `limit`, `total`. Emite `update:page`.
- Se sustituye el `UPagination` suelto en las 7 tablas: `ClientsTable`, `ProductsTable`, `UsersTable`, `BudgetsTable`, `IncidentsTable`, `CommercialManagementTable`, `BlacklistTable`.
- Visibilidad: el total se muestra siempre; el paginador y el salto solo con más de una página (se mantiene la regla de SPEC 15). Esto unifica el comportamiento: hoy `ClientsTable` muestra el paginador siempre y `UsersTable` solo con `total > limit`.
- Textos en `shared` (`shared.es.ts`).

### 3. Usuarios: botón de editar

- Renombrar `UsersEditUsermodal.vue` → `UsersEditUserModal.vue` (usar `git mv` para conservar el historial).
- Verificar que el modal abre, precarga los datos y que `PUT /user/:id` guarda y refresca la tabla.

### 4. Dashboard del usuario

- El dashboard sin contenido se sustituye por una página mínima `app/pages/(dashboard)/index.vue` sin interfaz, solo con un middleware que redirige (Nuxt necesita una ruta `/` para ejecutarlo). Función `getHomePath(role)` en `auth/domain/homePath.ts`.
- Redirección de `/` por rol:
  - `admin`, `commercial` → `/clients`.
  - `coordinator`, `read_only` → `/maps`.
- `useAuth.login` sigue haciendo `router.push('/')`; la redirección de `/` resuelve el destino. `auth.global.ts` y `role.ts` (que ya envían a `/`) siguen funcionando.
- Evitar bucles: el destino por rol debe ser siempre una ruta permitida para ese rol.
- Reflejar en `DashboardSideBar.vue` que no hay entrada «Dashboard» (hoy no la tiene; solo comprobar).

### 5. Filtros: lupa y «Limpiar filtros»

- **Lupa:** solo en el **primer** filtro de texto de cada tabla (hoy en `ClientsTable` está en el segundo, «Nombre», por detrás del ID). En tablas con un único campo, ese campo la lleva. Se quita `icon="i-lucide-search"` del resto.
- **Botón «Limpiar filtros»:**
  - Al final de la fila de filtros, `variant="outline"`, `color="neutral"`, icono `i-lucide-filter-x`.
  - Muestra el nº de filtros aplicados: `Limpiar filtros (n)` con el número en un `UBadge`.
  - `disabled` cuando `n === 0`.
  - Cuenta un filtro por cada campo con valor: texto no vacío; select distinto de «todos»; toggles activos (p. ej. «Solo pendientes» en incidencias).
  - Al pulsar, restablece todos los filtros a su valor por defecto y vuelve a la página 1.
- Para no repetir lógica: util `countActiveFilters` en `shared/utils/filters.ts` (cuenta valores no vacíos y distintos de `all`) y componente compartido `ClearFiltersButton.vue` en `shared/ui/components/`. Cada tabla restablece sus propios modelos; en Clientes el reset lo hace `useClients.clearFilters`.
- En `BlacklistTable` solo cuenta la búsqueda: el selector de orden es una ordenación, no un filtro, y no se restablece.
- Aplica a: clientes (10 campos), productos, usuarios (búsqueda, rol, estado), presupuestos, incidencias, gestión comercial y blacklist.

### 6. Presupuestos: limpiar filtros del catálogo

- En `BudgetCatalog.vue`, junto al título «Catálogo»: botón **solo icono** (`i-lucide-filter-x`, `variant="ghost"`, `aria-label` y `title` «Limpiar filtros»), `disabled` sin filtros activos (búsqueda por descripción y familia distinta de «todas»).
- Reutiliza `countActiveFilters`; restablece descripción y categoría (`ALL_CATEGORIES`).

### 7. Presupuestos: aviso sobre los botones de acción

- En `BudgetActionsBar.vue` el aviso de bloqueo («Añade productos al presupuesto…», «Corrige los errores…», etc.) pasa de texto `text-xs` alineado a la izquierda a un aviso **alineado a la derecha, justo encima de los botones**, con más peso visual:
  - Fondo y borde suaves del color de aviso (`bg-warning/10`, `border-warning/30`), `text-sm font-medium`, icono `i-lucide-triangle-alert`, `rounded-md`.
  - Contraste de texto ≥ 4,5:1 en modo claro y oscuro (usar el token `warning` con un tono oscuro en claro; comprobarlo, igual que en SPEC 15).
  - Se mantiene `role="status"` y `aria-describedby` en el botón Guardar.

**Out of scope:**

- Página de inicio con datos útiles (incidencias abiertas, presupuestos recientes): necesita su propia spec.
- Selector de filas por página (10/25/50).
- Filtros de `/maps` (`MapsFilters`) y del modal `PlaceSelectCommercialModal`.
- Tests automatizados.

## Implementation plan

1. `auth.es.ts` y `layouts/auth.vue`: texto y tamaño.
2. Shared: `TablePagination.vue`, `ClearFiltersButton.vue`, `useFilterCount`, `shared.es.ts`.
3. Aplicar a las 7 tablas: pie de tabla, lupa solo en el primer filtro y botón de limpiar (un commit por bloque lógico si es posible).
4. `git mv` del modal de edición de usuario y comprobación manual.
5. Eliminar `index.vue` del dashboard, añadir la redirección por rol y revisar `useAuth`, `auth.global.ts` y `role.ts`.
6. `BudgetCatalog.vue` y `budgets.es.ts`: botón de limpiar filtros.
7. `BudgetActionsBar.vue`: nuevo estilo y posición del aviso.
8. **Documentación:**
   - `docs/budgets-flujo-funcional.md`: boceto de «Formulario» (botón de limpiar en el catálogo y aviso sobre los botones), «Base» y fila «Specs».
   - `docs/claims-flujo-funcional.md`: sección de la tabla de incidencias (pie con total y salto de página, «Limpiar filtros»), «Base» y mapa specs → secciones.
   - `AGENTS.md`: mencionar los componentes compartidos de tabla (`TablePagination`, `ClearFiltersButton`) y que la raíz `/` redirige por rol.

## Acceptance criteria

- [ ] El login muestra «Gestión interna avanzada» con una letra un escalón más pequeña y sin desbordar a 1024 px.
- [ ] Las 7 tablas muestran «11 - 20 de **N** registros» al pie; con más de 10 registros aparece el selector de registros por página y con varias páginas, el paginador y «Ir a [n] página»; escribir `33` + Enter salta a la página 33 (o a la última si hay menos); un valor inválido no cambia la página.
- [ ] El botón de editar de `/users` abre el modal con los datos del usuario y guarda correctamente.
- [ ] Entrar en `/` con `admin` o `commercial` lleva a `/clients`; con `coordinator` o `read_only`, a `/maps`. No existe la página de dashboard y no hay bucles de redirección.
- [ ] En cada tabla solo el primer filtro de texto tiene lupa; las tablas con un solo campo lo muestran en ese campo.
- [ ] «Limpiar filtros» está desactivado sin filtros, muestra el nº correcto de filtros aplicados y al pulsarlo restablece filtros y página.
- [ ] El catálogo de `/budgets/new` tiene un botón de icono para limpiar filtros, desactivado sin filtros.
- [ ] El aviso de `/budgets/new` aparece encima de los botones, a la derecha, con fondo de aviso y contraste suficiente.

## Iteración 2 — Pulido del pie de tabla y botones

- **Pie de tabla (`TablePagination`):** «11 - 20 de **41.592** registros» con el total en negrita y mayor tamaño; paginador con primera y última página y puntos suspensivos (`show-edges`, `sibling-count=1`, variante fantasma con la activa en contorno); `USelect` «10 / página» con 10, 25, 50 y 100 (si el servidor devuelve otro límite, se añade a la lista); campo «Ir a [n] página». El selector aparece con más de 10 registros; paginador y salto, con más de una página.
- **Cambio de límite:** emite `update:limit`; cada página fija `limit`, vuelve a la página 1 y recarga. El límite que devuelve el servidor sigue mandando (los composables lo releen de `pagination.limit`). El máximo de 100 coincide con el contrato de incidencias; en el resto de listados queda por confirmar con backend.
- **«Limpiar filtros» de las tablas:** `color="primary"` y `variant="soft"` (fondo claro, sin llegar a botón sólido).
- **Catálogo de presupuestos:** el botón de icono reutiliza `ClearFiltersButton compact` (mismo tono primario suave que las tablas, con borde fino y el número de filtros aplicados).
- **Texto:** «Añade productos al presupuesto para poder exportarlo o guardarlo» (`budgets.export.blocked.noLines`).
