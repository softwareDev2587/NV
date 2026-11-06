# SPEC 15 — Pulido de UX tras la crítica de diseño

> **Status:** implementado
> **Depends on:** SPEC 03, SPEC 08, SPEC 12, SPEC 14
> **Date:** 2026-11-06
> **Objective:** Corregir los problemas de diseño detectados en la crítica de 6 pantallas (`/claims`, `/login`, `/incidents`, `/incidents/[id]`, `/budgets/new`, `/maps`) y en la revisión posterior de `/users`: triage de incidencias, formularios y botones con el tamaño adecuado, contraste del color primario, ayuda en el flujo público y coherencia del selector de tema.

## Scope

**In:**

- **Incidencias (`/incidents`):** tabla de 5 columnas (N.º, Cliente, Teléfono, Fecha, Estado); la columna Cliente agrupa nombre comercial y, atenuados, ID, razón social y CIF; el N.º de incidencia es un enlace real; filtro rápido «Solo pendientes»; fondo de aviso en filas pendientes; paginación solo si `total > limit`.
- **Detalle de incidencia:** el botón de estado deshabilitado («Sin cambios») usa un estilo atenuado y solo es primario cuando hay cambio.
- **Flujo público (`/claims`):** desplegable «¿Qué son la serie y el número?» en el paso 1; el layout público usa `UColorModeSwitch` como el dashboard.
- **Login:** panel de marca con muescas de albarán y formulario sin tarjeta, con `autocomplete` y botón a ancho completo; en móvil el logo va sobre el formulario.
- **Color primario:** en modo claro `--ui-primary` pasa a `copri-600` para que el texto blanco supere 4,5:1.
- **Presupuestos (`/budgets/new`):** cabecera en una línea desde 1360 px (dos columnas por debajo), «Válido hasta» como texto de solo lectura, nombres de producto a dos líneas, catálogo más ancho y estado vacío con instrucción y recordatorio del precio mínimo.
- **Usuarios (`/users`):** KPIs con tokens semánticos e iconos distintos, acciones de la tabla con nombre accesible y paginación condicional.
- **Botones y modales:** los CTA de cabecera («Agregar usuario», «Nuevo presupuesto») pasan a `size="lg"` con icono; los modales de crear y editar usuario pasan a `sm:max-w-2xl` y sus botones a `size="lg"` con icono.
- **Menú y movimiento:** icono de documento para «Presupuestos»; los puntos de «escribiendo» respetan `prefers-reduced-motion`.
- **Repositorio:** `.playwright-mcp/` en `.gitignore`.
- **Documentación:** `docs/claims-flujo-funcional.md` y `docs/budgets-flujo-funcional.md`.

**Out of scope:**

- Columnas de albarán, producto y motivo y ordenación por estado en el listado de incidencias: `GET /claims/incidents` no devuelve esos datos ni admite orden; requiere ampliar el contrato con backend.
- Cambiar el cliente por defecto «Pendiente de alta» en presupuestos: es una regla acordada (ver `docs/budgets-flujo-funcional.md`).
- Home del dashboard con incidencias abiertas y presupuestos recientes: funcionalidad nueva que necesita su propia spec.
- `/maps` (lista de prospectos, tokens y estados): bloqueado hasta disponer de la API de pago de Google Maps (`BillingNotEnabledMapError`).
- Contraseña visible en el modal de alta de usuario (decisión pendiente de producto) y tests automatizados.

## Implementation plan

1. `IncidentsTable.vue` y `claims.es.ts`: columnas, enlace, filtro «Solo pendientes», resalte de pendientes y paginación condicional.
2. `IncidentDetailStatusCard.vue`: color y variante del botón según `isDirty`.
3. `ClaimStepDeliveryNote.vue`, `claims.es.ts` y `claim.vue`: desplegable de ayuda y `UColorModeSwitch`.
4. `auth.vue`, `AuthLoginForm.vue` y `auth.es.ts`: nuevo login.
5. `main.css`: `--ui-primary` en modo claro (`:root:not(.dark)`).
6. `BudgetHeader.vue`, `BudgetCatalogItem.vue`, `BudgetLinesPanel.vue`, `budgets.es.ts` y `budgets/new.vue`: cabecera, nombres y estado vacío.
7. `users.vue`, `budgets/index.vue`, modales de `app/modules/users/ui/components/modals/`, `UsersTable.vue`, `UserKpiList.vue`, `UserKpiItem.vue` y `users.es.ts`: botones, modales, KPIs y acciones.
8. `DashboardSideBar.vue` y `AiChat.vue`: icono de Presupuestos y movimiento reducido.
9. **Documentación:**
   - `docs/claims-flujo-funcional.md`: sección 5.1 (ayuda del paso 1), sección 6.1 (tabla «Navegación» y descripción de columnas, filtro «Solo pendientes», paginación), sección 6.2 (botón de estado), «Base» y mapa specs → secciones.
   - `docs/budgets-flujo-funcional.md`: boceto de «Formulario» y puntos 1–3 (cabecera en una línea, validez de solo lectura, nombres en dos líneas, estado vacío), «Base» y fila «Specs» de la tabla de referencias.

## Acceptance criteria

- [ ] `/incidents` muestra 5 columnas sin scroll horizontal a 1440 px; el N.º abre el detalle con clic, en nueva pestaña y con teclado; «Solo pendientes» alterna el filtro de estado; la paginación solo aparece con más de una página.
- [ ] El botón de estado del detalle es primario con cambios y atenuado sin ellos.
- [ ] `/claims` paso 1 muestra el desplegable de ayuda y el layout público usa el mismo interruptor de tema que el dashboard.
- [ ] El login muestra el panel de marca desde `lg` y el logo sobre el formulario en móvil, en claro y oscuro; el botón primario en claro tiene un contraste de al menos 4,5:1.
- [ ] A 1366 y 1440 px los cinco campos de la cabecera del presupuesto van en una línea con los controles alineados; por debajo de 1360 px pasan a dos columnas.
- [ ] Los nombres largos del catálogo se parten en dos líneas y el panel de líneas vacío explica cómo empezar.
- [ ] «Agregar usuario» y «Nuevo presupuesto» miden 36 px de alto y llevan icono; los modales de crear y editar usuario miden 672 px de ancho.
- [ ] Las acciones de la tabla de usuarios tienen nombre accesible.
- [ ] `docs/claims-flujo-funcional.md` y `docs/budgets-flujo-funcional.md` reflejan todos los cambios anteriores y citan esta spec.
- [ ] `eslint` y `prettier` sin errores y sin nuevos hallazgos del detector de Impeccable.
