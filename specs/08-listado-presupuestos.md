# SPEC 08 — Listado de presupuestos

> **Status:** implementado
> **Depends on:** SPEC 05, SPEC 07
> **Date:** 2026-11-05
> **Objective:** Añadir en `/budgets` un listado paginado de presupuestos (mock), con búsqueda y filtro de estado, que abra la vista previa del PDF al pulsar una fila.

## Why this spec exists

Hasta ahora la entrada del menú «Generar Presupuesto» lleva directamente al formulario (`/budgets/new`). No hay forma de consultar los presupuestos ya hechos. Esta spec convierte la entrada en «Presupuestos», que abre un listado con la misma estructura que la vista de usuarios (`app/pages/(dashboard)/users.vue`). Desde ese listado se llega al formulario.

El backend todavía no expone presupuestos, así que el listado y el detalle se sirven con un mock tras la misma flag que el catálogo (`useBudgetMocks`). La vista previa reutiliza tal cual el modal y la generación de PDF de la SPEC 07. Para eso, el detalle de un presupuesto se transforma en un `BudgetDocument`.

## Scope

**In:**

- **Menú:**
  - `sideBar.budget` pasa a «Presupuestos» (`app/modules/shared/ui/shared.es.ts`).
  - En `DashboardSideBar.vue` la entrada apunta a `/budgets`.
- **Página `app/pages/(dashboard)/budgets/index.vue`:**
  - Misma estructura que `users.vue`: `UDashboardPanel`, `DashboardSubMenu` con título «Presupuestos», tabla en `#body` y modal fuera del panel.
  - Botón «Nuevo presupuesto» (`color="primary"`, `size="sm"`) en el slot `#right` del submenú. Navega a `/budgets/new`.
  - `definePageMeta`: layout `dashboard`, middleware `role`, `allowedRoles: ['admin', 'commercial']`.
  - No tiene KPIs.
- **Componente `BudgetsTable.vue`** en `app/modules/budgets/ui/components/`, con el patrón de `UsersTable.vue`:
  - Buscador `UInput` con icono de lupa y placeholder «Buscar por nº de presupuesto o cliente».
  - `USelect` de estado con las opciones «Todos los estados», «En curso» y «Finalizado».
  - `UTable` con 6 columnas:
    - Nº presupuesto (`number`, en negrita).
    - Cliente: `clientName`, o «Pendiente de alta» si es `null`.
    - Fecha: `dd/mm/aaaa` con `formatInputDate`.
    - Fecha validez: `dd/mm/aaaa`.
    - Comercial: `commercial.fullName`.
    - Estado: `UBadge` `variant="subtle"`, con `color="success"` para «En curso» y `color="neutral"` para «Finalizado».
  - `UPagination` alineada a la derecha, 10 por página.
  - Las filas se pueden pulsar (`cursor-pointer` y hover). Al pulsar una, se emite `select` con el presupuesto.
  - Sin resultados, la tabla muestra «No hay presupuestos que coincidan con la búsqueda».
- **Composable `useBudgets.ts`** (`ui/composables/`), con el patrón de `useUsers.ts`:
  - Estado: `budgets`, `page`, `limit` (10), `total`, `q`, `statusFilter` (`'all'` por defecto) y `loading`.
  - `fetchBudgets()` llama al repositorio. Los errores salen con `useErrorToast`.
  - `watch(q)` con debounce de 300 ms y `watch(statusFilter)` vuelven a la página 1 y recargan.
- **Vista previa al pulsar una fila.** Composable `useBudgetPreview.ts`:
  1. Pide `GET /budgets/:id`.
  2. Construye el `BudgetDocument` con `buildBudgetDocumentFromDetail`.
  3. Genera el blob con `useBudgetPdf().generateBlob`.
  4. Abre `BudgetPreviewModal` (SPEC 07), sin cambios en el componente.
  5. «Descargar PDF» descarga el mismo documento con `useBudgetPdf().download`.
  - Mientras carga, `previewLoading` pone la tabla en estado de carga y se ignoran más clics.
  - Si falla el detalle o el PDF, se muestra un toast de error y el modal no se abre.
- **Infra:**
  - En `budgetsApiPaths.ts`: `list: '/budgets'` y `detail: (id: string) => '/budgets/' + id`.
  - DTOs nuevos en `infra/dto/BudgetsDto.ts`: `BudgetStatusDto`, `BudgetListItemDto`, `BudgetsDto`, `BudgetDetailLineDto` y `BudgetDetailDto`.
  - Query nueva en `infra/queries/BudgetsQuery.ts`.
  - Repositorio `infra/budgetsRepository.ts` con `getBudgets(query)` y `getBudget(id)`. Con `useBudgetMocks` usa el mock y sin la flag usa `$api`. Siempre devuelve dominio.
  - Mock `infra/mock/budgetsMock.ts` con 600 ms de latencia:
    - **25 presupuestos** con números `PRE-2026-0001` a `PRE-2026-0025`.
    - Mezcla de clientes con nombre y 3 con `clientName: null`, 4 comerciales ficticios y unos 2/3 «En curso».
    - Cada uno tiene de 1 a 5 líneas tomadas de los productos de `budgetCatalogMock.ts` (descripción, empaquetado y tarifa como precio), y algunos llevan descuento general.
    - `getBudgets` filtra `search` (coincidencia parcial sin distinguir mayúsculas sobre `number` y `clientName`) y `status`, ordena por `date` descendente (y `number` descendente si empatan) y pagina.
    - `getBudget(id)` devuelve el detalle. Con un id desconocido rechaza con un error `{ statusCode: 404, errorCode: 'budget.notFound', … }`, con la forma de `FetchError<Error>`.
- **Dominio:**
  - `domain/Budget.ts` con los tipos `BudgetStatus`, `BudgetListItem`, `Budgets` y `BudgetDetail` y sus mappers `buildBudgetListItem`, `buildBudgets` y `buildBudgetDetail`.
  - `buildBudgetDocumentFromDetail(detail, pendingClientName)` en `domain/BudgetDocument.ts`.
  - `calculateLineSubtotal` pasa a recibir solo los campos de importe (`BudgetLineAmounts`). La firma sigue siendo compatible con `BudgetLine`.
  - Se extrae `calculateBudgetTotals(linesSubtotal, generalDiscount)` de `calculateBudgetSummary`. Las fórmulas RN-14 y RN-20 quedan en un solo sitio, y `calculateBudgetSummary` pasa a usarla.
- **`BudgetDocument` y PDF:**
  - `BudgetDocument` gana `number: string | null` y `commercialName: string | null`.
  - `buildBudgetDocument` (formulario) recibe los dos campos de forma opcional y, si faltan, los deja en `null`. En esta spec el formulario no los pasa.
  - `buildBudgetPdfDefinition` pinta «Nº presupuesto» como primera fila de datos y «Comercial» después de «Cliente». Cada fila solo aparece si su valor no es `null`.
  - `buildBudgetFileName` antepone el número en slug si existe: `presupuesto-pre-2026-0001-{cliente}-{fecha}.pdf`. Sin número, el nombre no cambia.
- **i18n** en `budgets.es.ts`:
  - Bloque `list`: título, subtítulo, botón «Nuevo presupuesto», placeholder del buscador, opciones de estado, cabeceras de columna, «Pendiente de alta» y texto vacío.
  - En `export.pdf`, las etiquetas «Nº presupuesto» y «Comercial».
  - En `errors` (o el bloque de errores que use `useErrorToast`), la clave de `budget.notFound`: «El presupuesto no existe».
- **Documentación:** actualizar `docs/budgets-flujo-funcional.md` y `docs/budgets-endpoints.md` (ver el paso 9 del plan).
- Verificación de interfaz con el MCP de Playwright, en claro y oscuro.

**Out of scope (for future specs):**

- Crear el presupuesto desde el listado de forma persistente. Guardar el formulario (`POST /budgets`) es otra spec.
- Editar, duplicar o borrar presupuestos, y abrir uno en el formulario.
- Cambiar el estado de un presupuesto desde la UI.
- Filtros por comercial o por rango de fechas, y ordenación por columnas.
- KPIs del listado.
- Filtrar el listado por rol: todos los roles ven todos los presupuestos.
- Campo Comercial en el formulario (SPEC 09).
- Tests automatizados.

## Data model

Contrato con el backend (`infra/dto/BudgetsDto.ts` y `infra/queries/BudgetsQuery.ts`):

```ts
type BudgetStatusDto = 'in_progress' | 'finished'

type BudgetListItemDto = {
  id: string
  number: string // 'PRE-2026-0001'
  clientName: string | null // null = cliente «Pendiente de alta»
  date: string // 'YYYY-MM-DD'
  validUntil: string // 'YYYY-MM-DD'
  commercial: { id: string; fullName: string }
  status: BudgetStatusDto
}

type BudgetsDto = {
  pagination: { total: number; page: number; limit: number }
  items: BudgetListItemDto[]
}

type BudgetDetailLineDto = {
  productId: string
  description: string
  packaging: string | null
  quantity: number
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
}

type BudgetDetailDto = BudgetListItemDto & {
  attention: string | null
  lines: BudgetDetailLineDto[]
  generalDiscount: { percent: number; amount: number }
}

type BudgetsQuery = {
  page?: number
  limit?: number
  search?: string // nº de presupuesto o nombre de cliente; no se envía si está vacío
  status?: BudgetStatusDto // no se envía con «Todos los estados»
}
```

Dominio (`domain/Budget.ts`):

```ts
type BudgetStatus = 'in_progress' | 'finished'

type BudgetListItem = {
  id: string
  number: string
  clientName: string | null
  date: string
  validUntil: string
  commercial: { id: string; fullName: string }
  status: BudgetStatus
}

type Budgets = {
  budgets: BudgetListItem[]
  pagination: { total: number; page: number; limit: number }
}

type BudgetDetailLine = Omit<BudgetDetailLineDto, 'packaging'> & { packaging: string } // null → ''

type BudgetDetail = BudgetListItem & {
  attention: string | null
  lines: BudgetDetailLine[]
  generalDiscount: BudgetGeneralDiscount
}
```

Cambios en tipos existentes:

```ts
// domain/budgetCalculations.ts
type BudgetLineAmounts = Pick<
  BudgetLine,
  'price' | 'quantity' | 'erpDiscountPercent' | 'discountPercent' | 'discountAmount'
>
// calculateLineSubtotal(line: BudgetLineAmounts): number
// calculateBudgetTotals(linesSubtotal, generalDiscount): { generalDiscount, taxableBase, vat, total }

// domain/BudgetDocument.ts
type BudgetDocument = {
  number: string | null // nuevo; null desde el formulario
  clientName: string
  commercialName: string | null // nuevo; null hasta SPEC 09
  date: string
  validUntil: string
  attention: string | null
  lines: BudgetDocumentLine[]
  summary: Pick<
    BudgetSummary,
    'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'vat' | 'total'
  >
}
// buildBudgetDocumentFromDetail(detail: BudgetDetail, pendingClientName: string): BudgetDocument
```

Conventions:

- Las líneas del detalle son una instantánea guardada: no traen `prices` ni `stock`, y no se revalida el mínimo. El resumen se recalcula con las fórmulas RN-13, RN-14 y RN-20 a partir de esos importes.
- Fechas en `YYYY-MM-DD`, que se muestran con `formatInputDate` (`app/modules/shared/utils/date`).
- Los parámetros vacíos no se envían, igual que en el catálogo.

## Implementation plan

1. **Infra base:**
   - DTOs y query nuevos, rutas `list` y `detail` en `budgetsApiPaths.ts` y exportaciones en los barrels.
   - Mock `budgetsMock.ts` con la semilla de 25 presupuestos, filtros, orden, paginación y 404.
   - Comprobación: `pnpm lint` sin errores.
2. **Dominio:**
   - `domain/Budget.ts` con tipos y mappers.
   - Refactor de `budgetCalculations.ts`: `BudgetLineAmounts` y `calculateBudgetTotals`, que pasa a usar `calculateBudgetSummary`.
   - Comprobación: `/budgets/new` da los mismos importes que antes (captura 4: 256,25 / 53,81 / 310,06 €).
3. **Repositorio** `budgetsRepository.ts` con `getBudgets` y `getBudget` sobre la flag `useBudgetMocks`. Devuelve dominio.
4. **`BudgetDocument` y PDF:**
   - Campos `number` y `commercialName`.
   - `buildBudgetDocumentFromDetail`.
   - Filas condicionales en `buildBudgetPdfDefinition`.
   - Nombre de fichero con número.
   - Comprobación: el PDF desde `/budgets/new` es idéntico al de la SPEC 07.
5. **i18n:** bloque `list`, etiquetas del PDF y error `budget.notFound` en `budgets.es.ts`.
6. **Composables:**
   - `useBudgets.ts`: listado, filtros, paginación y watchers.
   - `useBudgetPreview.ts`: detalle, documento, blob, `previewLoading` y errores.
7. **Componente `BudgetsTable.vue`:** filtros, columnas, badges de estado, fila pulsable, vacío y paginación.
8. **Página y menú:**
   - `app/pages/(dashboard)/budgets/index.vue` con el botón «Nuevo presupuesto» y el modal conectado.
   - Etiqueta y ruta del menú.
   - Verificación MCP: listado, filtros, paginación, clic en una fila → modal, descarga, claro/oscuro y consola limpia.
9. **Documento funcional:** actualizar `docs/budgets-flujo-funcional.md`:
   - **Título e introducción:** pasa a «Documento funcional: Presupuestos (budgets)». Cubre `/budgets` y `/budgets/new`. «Estado actual» añade que el listado y el detalle se sirven con mock.
   - **§2 Glosario:** Nº presupuesto (`PRE-AAAA-NNNN`), Estado (En curso / Finalizado) y Comercial del presupuesto.
   - **§3 Actores, rutas y roles:** filas `/budgets`, `GET /budgets` y `GET /budgets/:id` (`admin` y `commercial`), con la nota «todos los roles ven todos los presupuestos».
   - **§4 Flujo:** subsección nueva «Listado de presupuestos» (búsqueda, estado, paginación y clic en la fila → vista previa con descarga) y botón «Nuevo presupuesto».
   - **§5 Endpoints:**
     - 5.5 `GET /budgets`: query, orden por fecha descendente, búsqueda por número o cliente y respuesta de ejemplo.
     - 5.6 `GET /budgets/:id`: respuesta de ejemplo y 404 `budget.notFound`.
   - **§6 Interfaces:** los DTOs, la query y el dominio de esta spec, y los campos nuevos de `BudgetDocument`.
   - **§7 Reglas:** nueva sección 7.7 «Listado»:
     - **RN-23:** búsqueda (debounce de 300 ms, número o cliente), filtro de estado, vuelta a la página 1 y 10 por página.
     - **RN-24:** estado «En curso» en verde y «Finalizado» en gris.
     - **RN-25:** el PDF del listado se construye con el detalle y recalcula el resumen con RN-13, RN-14 y RN-20, sin revalidar el mínimo.
     - **RN-26:** filas «Nº presupuesto» y «Comercial» del PDF, que solo aparecen si hay valor, y nombre de fichero con el número.
   - **§9 Errores y estados:** listado vacío, carga de la vista previa y error del detalle (toast).
   - **§10 Responsabilidades:** el backend pagina, filtra y ordena el listado, sirve el detalle y numera los presupuestos.
   - **§11 Mock vs. realidad:** fila de `budgetsMock.ts` (25 presupuestos, 600 ms).
   - **§12 Preguntas abiertas:** P9 «¿Quién y cuándo asigna el número?» y P10 «¿Qué hace pasar un presupuesto a Finalizado?».
   - **§13 Anexos:** ficheros nuevos.
   - En `docs/budgets-endpoints.md`: contrato de `GET /budgets` y `GET /budgets/:id` (query, respuesta, errores y ejemplo `curl`).
10. **Pulido:** `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] El menú lateral muestra «Presupuestos» (no «Generar Presupuesto») y lleva a `/budgets`.
- [ ] La entrada «Presupuestos» del menú aparece activa en `/budgets` y en `/budgets/new`.
- [ ] `/budgets` es accesible para `admin` y `commercial`. Con otro rol redirige a `/`.
- [ ] La cabecera de `/budgets` tiene el botón «Nuevo presupuesto», que navega a `/budgets/new`.
- [ ] La tabla muestra las columnas Nº presupuesto, Cliente, Fecha, Fecha validez, Comercial y Estado, en ese orden.
- [ ] Al cargar se ven 10 filas ordenadas por fecha descendente y la paginación indica 3 páginas (25 presupuestos).
- [ ] Las fechas se muestran como `dd/mm/aaaa`.
- [ ] Un presupuesto con `clientName: null` muestra «Pendiente de alta» en Cliente.
- [ ] «En curso» se pinta con badge verde y «Finalizado» con badge gris.
- [ ] Escribir `0003` en el buscador muestra solo `PRE-2026-0003`, tras 300 ms y desde la página 1.
- [ ] Escribir parte del nombre de un cliente, sin respetar mayúsculas, filtra sus presupuestos.
- [ ] Elegir «Finalizado» en el select muestra solo presupuestos finalizados. «Todos los estados» vuelve a mostrarlos todos.
- [ ] Una búsqueda sin resultados muestra «No hay presupuestos que coincidan con la búsqueda».
- [ ] Al pulsar una fila, la tabla muestra carga y después se abre el modal de vista previa con el PDF de ese presupuesto.
- [ ] El PDF del modal muestra Nº presupuesto, Cliente, Comercial, Fecha y Válido hasta, además de sus líneas y un resumen coherente con ellas.
- [ ] «Descargar PDF» en el modal descarga `presupuesto-pre-2026-XXXX-{cliente}-{fecha}.pdf`, y «Cerrar» cierra el modal.
- [ ] Si `GET /budgets/:id` falla, aparece un toast de error y el modal no se abre.
- [ ] El PDF generado desde `/budgets/new` no muestra las filas «Nº presupuesto» ni «Comercial» y conserva su nombre de fichero de la SPEC 07.
- [ ] Los importes de `/budgets/new` siguen siendo los de la captura 4 (Subtotal 256,25 €, IVA 53,81 €, Total 310,06 €).
- [ ] `docs/budgets-flujo-funcional.md` describe `/budgets`, `GET /budgets` y `GET /budgets/:id` y contiene las reglas RN-23 a RN-26.
- [ ] `docs/budgets-endpoints.md` contiene el contrato de `GET /budgets` y `GET /budgets/:id`.
- [ ] Claro y oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** dos specs. Esta cubre el listado; los ajustes del formulario (comercial y stock) van en la SPEC 09. Así se revisan y se implementan por separado.
- **Sí:** listado en `/budgets` y formulario en `/budgets/new`, con el botón «Nuevo presupuesto» en la cabecera, como «Añadir usuario» en usuarios.
- **No:** dos entradas en el menú. Una sola entrada es más limpia y el botón sigue el patrón de usuarios.
- **Sí:** endpoint de listado ligero más endpoint de detalle. El listado no carga líneas que no se ven; el detalle solo se pide al abrir la vista previa.
- **No:** líneas incluidas en el listado. Haría el payload pesado sin necesidad.
- **Sí:** búsqueda (número o cliente) y filtro de estado, con paginación de 10.
- **No:** KPIs, filtro por comercial ni rango de fechas. No se han pedido.
- **Sí:** todos los roles ven todos los presupuestos. No se filtra por usuario.
- **Sí:** «En curso» en verde (`success`) y «Finalizado» en gris (`neutral`), los dos `subtle`, como los badges de usuarios.
- **Sí:** número con formato `PRE-AAAA-NNNN`. Lo genera el backend; el mock lo simula.
- **Sí:** el PDF añade «Nº presupuesto» y «Comercial», pero solo cuando tienen valor. Desde el formulario no hay número porque el presupuesto no se guarda.
- **Sí:** el detalle es una instantánea sin `prices` ni `stock`. El resumen se recalcula con las mismas fórmulas y no se revalida el mínimo, porque el presupuesto ya está hecho.
- **Sí:** extraer `calculateBudgetTotals` y aceptar `BudgetLineAmounts` en `calculateLineSubtotal`. Se reutilizan las fórmulas sin duplicarlas y sin inventar datos de catálogo para el detalle.
- **Sí:** mismo `BudgetPreviewModal` y mismo `useBudgetPdf` de la SPEC 07, sin cambios en el modal.
- **Sí:** mock detrás de la flag existente `useBudgetMocks`. No se añade otra flag.

## Risks

| Risk                                                                                | Mitigation                                                                                                                    |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| La entrada del menú no queda activa en `/budgets/new` (coincidencia exacta de ruta) | Criterio de aceptación explícito. Si no se marca, se ajusta la coincidencia del item en `DashboardSideBar.vue`                |
| El evento de clic de fila de `UTable` difiere entre versiones de Nuxt UI            | Se usa el evento de selección de fila de la versión instalada y se verifica con el MCP                                        |
| Doble clic rápido en filas genera dos PDFs y abre el modal dos veces                | `previewLoading` ignora clics mientras hay una vista previa en curso                                                          |
| Refactor de `calculateBudgetSummary` cambia los importes del formulario             | Criterio de aceptación con los importes de la captura 4                                                                       |
| El contrato real de `GET /budgets` difiere del mock                                 | El contrato queda documentado en `docs/budgets-endpoints.md` para que backend lo implemente igual; el repositorio aísla la UI |

## What is **not** in this spec

- Guardar, editar, duplicar o borrar presupuestos, y cambiar su estado.
- Filtros por comercial o fechas, ordenación por columnas y KPIs.
- Filtrar el listado por rol.
- Campo Comercial en el formulario y retirada del stock (SPEC 09).
- Tests automatizados.
