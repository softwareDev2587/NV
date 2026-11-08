# SPEC 16 — Presupuestos: integración con el backend real y guardado

> **Status:** Aprobado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08, SPEC 09, SPEC 13, SPEC 14
> **Date:** 2026-11-08
> **Objective:** Retirar los mocks de presupuestos y adaptar el frontend al contrato real del backend: IVA por línea con cálculo en céntimos, estados `active`/`expired`, categorías propias y guardado con `POST /budgets`.

## Why this spec exists

Backend ha terminado `GET /budgets/catalog`, `GET /budgets/catalog/categories`, `GET /budgets`, `GET /budgets/{id}` y `POST /budgets` (guía `budgets-frontend-api.md`, 7-nov-2026). Donde esa guía y `docs/budgets-flujo-funcional.md` discrepan, manda la guía: describe lo que el servidor hace.

No basta con apagar `NUXT_PUBLIC_USE_BUDGET_MOCKS`. El contrato real cambia reglas que el frontend daba por cerradas:

- El IVA ya no es un 21 % fijo: cada producto trae su `vatRate` y el servidor lo calcula **por línea**, redondeando a céntimos. Si el formulario no replica ese algoritmo al céntimo, marcará líneas bajo mínimo distintas a las del servidor.
- Los estados pasan de `in_progress`/`finished` a `active`/`expired`.
- «Pendiente de alta» no existe: el cliente es obligatorio y empieza vacío.
- Hasta ahora no se guardaba nada. Con `POST /budgets` el presupuesto recibe su número `PRE-AAAA-NNNN` y la vista previa y el PDF salen de lo guardado.

Esta spec cierra los `TODO` de mocks que quedaban en `budgetCatalogRepository.ts`, `budgetsRepository.ts` y `nuxt.config.ts`.

## Scope

**In:**

- **Retirada de mocks:**
  - Borrar `app/modules/budgets/infra/mock/` (`budgetCatalogMock.ts`, `budgetsMock.ts`).
  - Quitar `useBudgetMocks` de `nuxt.config.ts` y `NUXT_PUBLIC_USE_BUDGET_MOCKS` de `.env.example`.
  - `budgetCatalogRepository` y `budgetsRepository` llaman siempre a la API.
- **Categorías:** `getCategories` pasa de `productsRepository().getFamilies()` a `GET /budgets/catalog/categories` (array `{ id, name }`).
  - Se quita la opción «Sin categoría» (`categoryId=none`), porque backend responde 400 a cualquier valor que no sea un UUID.
  - Se quita la clave `budgets.catalog.noCategory`.
- **Estados:** `BudgetStatus` y `BudgetStatusDto` pasan a `'active' | 'expired'`.
  - Etiquetas: `active` → «En vigor» (verde), `expired` → «Caducado» (gris).
  - El filtro del listado envía `active`/`expired`.
  - Se cambia la clave i18n `budget.notFound` por `BUDGET_NOT_FOUND`.
- **Contrato del catálogo:**
  - `categoryId: string | null`.
  - Nuevo `vatRate: number` (4, 5, 10, 21; hay productos al 0 %).
  - `packaging` siempre `null`: se quita la columna «Empaquetado» de la tabla de líneas y del PDF. Se quita `packaging` del dominio (`BudgetCatalogProduct`, `BudgetLine`, `BudgetDetailLine`, `BudgetDocumentLine`).
  - El DTO mantiene `packaging: string | null` y `stock: number`, que el frontend ignora.
  - La etiqueta «Máx» **se mantiene** tal cual.
- **Sin «Pendiente de alta»:** el cliente empieza en `null` y es obligatorio.
  - Se elimina `PENDING_BUDGET_CLIENT_ID`, `buildPendingBudgetClientOption` y el tipo `'pending'` de `BudgetClientOption`.
  - Se quita la opción fija del select, el tag del label y las claves `header.pendingClient`, `header.pendingTag` y `header.clearClient`.
  - El listado conserva el texto `list.pendingClient` como respaldo si `clientName` llegara a ser `null`.
- **Cálculo de importes** (`budgetCalculations.ts`), replicando la sección 8 de la guía de backend:
  - Dinero en céntimos enteros y porcentajes en centésimas de punto, con `bigint` como en la implementación de referencia.
  - Redondeo a céntimos, mitad hacia arriba. Los dos descuentos porcentuales de línea (ERP y Dto %) se aplican juntos y se redondean **una sola vez**; después se resta el Dto €. Así lo hace el servidor (verificado contra el backend real).
  - Reparto del descuento general por mayor resto.
  - IVA por línea con el `vatRate` de la línea.
  - Mínimo: `redondear(base de línea / cantidad) < prices.min` en céntimos.
  - Se elimina `BUDGET_VAT_RATE`.
  - `BudgetSummary` gana `vatBreakdown` (tabla por tipo de IVA, de menor a mayor).
- **Desglose de IVA** en el resumen del formulario, en la vista previa y en el PDF. En la barra de acciones el compacto «IVA» sigue mostrando la cuota total.
- **Detalle con importes guardados:** `GET /budgets/{id}` trae `lines[].vatRate`, `subtotal`, `generalDiscountShare`, `taxableBase`, `vat` y `summary`. `buildBudgetDocumentFromDetail` usa esos importes **sin recalcular** (RN-25).
- **Guardar con `POST /budgets`:**
  - Command `CreateBudgetCommand` con `clientId`, `commercialId`, `date`, `attention`, `lines[]` y `generalDiscount`. No se envían importes.
  - `budgetsRepository().createBudget(command)` devuelve un `BudgetDetail`.
  - Botón «Guardar» en la barra de acciones, con los mismos motivos de bloqueo que ya existen (sin líneas, con errores, sin cliente, sin comercial).
  - Ver, Email y PDF solo se activan con el presupuesto guardado y usan la respuesta del servidor (con `number`).
  - Tras guardar, el formulario queda **bloqueado en solo lectura**, muestra el número y ofrece «Nuevo presupuesto», que vacía la cabecera y las líneas.
- **Errores del guardado:** se decide el texto por `errorCode`.
  - `BUDGET_INVALID`, `BUDGET_CLIENT_NOT_FOUND` y `BUDGET_COMMERCIAL_NOT_FOUND`: toast.
  - `BUDGET_PRODUCT_NOT_QUOTABLE` y `BUDGET_BELOW_MINIMUM_PRICE`: toast y líneas de `context.productIds` en rojo, con el aviso de la propia línea.
  - La marca de una línea desaparece al editarla o eliminarla.
- **Documentación:** actualizar `docs/budgets-flujo-funcional.md` y `docs/budgets-endpoints.md` (ver el paso 9) y la sección 4 de `AGENTS.md` (mocks de presupuestos).
- Verificación de interfaz con el MCP de Playwright contra el backend real, en claro y oscuro, con un usuario admin y otro comercial.

**Out of scope (for future specs):**

- Editar, duplicar o eliminar un presupuesto guardado.
- Cliente «Pendiente de alta» (backend lo añadirá más adelante).
- Validar el precio máximo (P8).
- Filtrar comerciales inactivos del select o limitar al comercial a sí mismo.
- Mostrar el tipo de IVA de cada línea en la tabla de líneas.
- Tests automatizados.

## Data model

Contrato (`infra/`):

```ts
// infra/dto/BudgetCatalogDto.ts — cambios en BudgetCatalogProductDto
categoryId: string | null
vatRate: number // % de IVA del producto
// packaging (siempre null) y stock (siempre 0) se mantienen, ignorados por el frontend

// infra/dto/BudgetsDto.ts
type BudgetStatusDto = 'active' | 'expired'

type BudgetDetailLineDto = {
  productId: string
  description: string
  packaging: string | null
  quantity: number
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
  vatRate: number
  subtotal: number // tras los descuentos de línea, antes del general
  generalDiscountShare: number
  taxableBase: number
  vat: number
}

type BudgetVatBreakdownDto = { vatRate: number; taxableBase: number; vat: number; total: number }

type BudgetDetailDto = BudgetListItemDto & {
  attention: string | null
  lines: BudgetDetailLineDto[]
  generalDiscount: { percent: number; amount: number }
  summary: {
    linesSubtotal: number
    generalDiscount: number
    taxableBase: number
    vat: number
    total: number
    vatBreakdown: BudgetVatBreakdownDto[]
  }
}

// infra/command/CreateBudgetCommand.ts
type CreateBudgetCommand = {
  clientId: string
  commercialId: string
  date: string // 'YYYY-MM-DD'
  attention: string // se recorta; vacío → el servidor guarda null
  lines: {
    productId: string
    quantity: number
    price: number
    erpDiscountPercent: number
    discountPercent: number
    discountAmount: number
  }[]
  generalDiscount: { percent: number; amount: number }
}
```

Dominio (`domain/`):

```ts
// BudgetCatalogProduct: categoryId: string | null, vatRate: number; sin packaging
// BudgetLine: + vatRate: number; sin packaging
// BudgetClientOption: { id: string; label: string; client: Client } (sin la variante 'pending')

// budgetCalculations.ts
type BudgetVatBreakdownRow = { vatRate: number; taxableBase: number; vat: number; total: number }

type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number
  taxableBase: number
  vat: number
  total: number
  vatBreakdown: BudgetVatBreakdownRow[]
  belowMinimumIds: Set<string>
}

// budgetExport.ts
type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient' | 'noCommercial' | 'notSaved'
// 'notSaved' va el último: solo bloquea Ver, Email y PDF, nunca el botón Guardar.

// BudgetDocument: summary pasa a incluir vatBreakdown; las líneas traen el subtotal guardado.
```

Conventions:

- Los importes se mantienen como `number` en euros en el dominio y la UI. Solo `budgetCalculations.ts` trabaja en céntimos y centésimas internamente.
- Todo número que se envíe va como número JSON con 2 decimales como máximo.
- El estado `active`/`expired` no se guarda: lo calcula el servidor con `validUntil`.
- Las claves de error siguen el patrón actual: la clave i18n es el `errorCode` (`BUDGET_NOT_FOUND`).

## Implementation plan

1. **Quitar los mocks:**
   - Borrar `infra/mock/`, `useBudgetMocks` en `nuxt.config.ts` y la variable de `.env.example`.
   - Simplificar `budgetCatalogRepository` y `budgetsRepository` a llamadas a la API.
   - `getCategories` llama a `GET /budgets/catalog/categories`. Añadir la ruta a `budgetsApiPaths.ts`.
   - Quitar «Sin categoría» de `BudgetCatalog.vue` y de `budgets.es.ts`.
   - Comprobación: catálogo, categorías y listado cargan datos reales.
2. **Estados:**
   - `active`/`expired` en `BudgetsDto.ts`, `Budget.ts`, `BudgetsQuery.ts`, `BudgetsTable.vue` y `budgets.es.ts`.
   - Cambiar `budget.notFound` por `BUDGET_NOT_FOUND`.
   - Comprobación: el filtro envía `status=active` y las etiquetas salen correctas.
3. **Contrato del catálogo:**
   - `categoryId` nullable y `vatRate` en DTO, `BudgetCatalogProduct` y `BudgetLine`.
   - Quitar `packaging` del dominio, de `BudgetLineRow.vue`, `BudgetLinesTable.vue`, del PDF y de las claves i18n de columnas.
   - Comprobación: la tabla y el PDF no tienen columna «Empaquetado».
4. **Sin «Pendiente de alta»:**
   - Quitar el tipo y el builder de `BudgetClientOption.ts`.
   - `useBudgetHeader` empieza con `client = null`.
   - Quitar la opción fija en `useBudgetClientSelect.ts`, el tag de `BudgetHeader.vue` y las claves i18n.
   - Ajustar `buildBudgetDocumentFromDetail` y `useBudgetPreview` para usar `list.pendingClient` como respaldo.
   - Comprobación: el formulario empieza con Cliente vacío y el motivo `noClient` bloquea la exportación.
5. **Cálculo en céntimos con IVA por línea:**
   - Reescribir `budgetCalculations.ts` según la sección 8 de la guía. Quitar `BUDGET_VAT_RATE`.
   - `BudgetSummary` devuelve `vatBreakdown`.
   - `BudgetSummary.vue` pinta una fila por tipo de IVA en lugar de «IVA (21 %)».
   - Textos nuevos en `budgets.summary` para el desglose.
   - Comprobación: salmón 3 × 30 € al 10 % y huevos 2 × 12 € al 4 % dan base 114,00, IVA 9,96 y total 123,96.
6. **Detalle e importes guardados:**
   - Ampliar `BudgetDetailDto` y el dominio `BudgetDetail` con las líneas y el `summary` del servidor.
   - `buildBudgetDocumentFromDetail` usa esos importes sin recalcular.
   - `BudgetDocument` incluye `vatBreakdown`. `buildBudgetDocument` (formulario) rellena el desglose desde el resumen calculado, de forma transitoria hasta el paso 8.
   - `buildBudgetPdfDefinition.ts` y `useBudgetPdf.ts` pintan el desglose en el PDF.
   - Comprobación: la vista previa de un presupuesto del listado muestra los importes guardados y el desglose.
7. **Guardado en infra y composable:**
   - `infra/command/CreateBudgetCommand.ts` y `budgetsRepository().createBudget` (`POST /budgets`) devuelve `BudgetDetail`.
   - `useBudgetSave.ts` expone `savedBudget`, `saving`, `save` y `rejectedProductIds`.
   - Claves i18n por `errorCode` para los seis errores de `POST`, con los textos propuestos por backend.
   - Comprobación: guardar con datos válidos devuelve un número `PRE-AAAA-NNNN`.
8. **Flujo del formulario:**
   - `BudgetActionsBar.vue` añade «Guardar».
   - `resolveBudgetExportBlockReason` incorpora `saved` y el motivo `notSaved`, con su tooltip y su aviso.
   - `new.vue` y los componentes del formulario pasan a solo lectura con el presupuesto guardado y muestran el número.
   - «Nuevo presupuesto» vacía la cabecera y las líneas y desbloquea el formulario.
   - Ver, Email y PDF usan `buildBudgetDocumentFromDetail(savedBudget)`.
   - Se borran `buildBudgetDocument` y `BuildBudgetDocumentInput`.
   - Las líneas de `rejectedProductIds` se marcan en rojo en `BudgetLineRow.vue`; la marca se limpia al editar o eliminar la línea.
   - Verificación MCP con admin y con comercial.
9. **Documentación:**
   - `docs/budgets-flujo-funcional.md`:
     - Glosario y flujo: estados `active`/`expired`, cliente obligatorio, guardado y formulario bloqueado.
     - §5 y §6: endpoints y contratos nuevos, incluido `POST /budgets` y `GET /budgets/catalog/categories`.
     - §7: RN-01 retirada (sin «Pendiente de alta», sin renumerar). RN-13 a RN-16, RN-20 y RN-21 sustituidas por el algoritmo en céntimos, con IVA por línea. RN-25 sin recalcular. Nuevas RN-31 (guardar y numerar), RN-32 (formulario bloqueado tras guardar) y RN-33 (rechazo del servidor marca las líneas).
     - §8: ejemplos con los importes de la guía (IVA por línea 53,82 y total 310,07; con el 8 %, descuento 20,27 y total 282,09).
     - §9 y §10: errores por `errorCode` y responsabilidades (el servidor recalcula y revalida el mínimo al guardar).
     - §11: mocks retirados.
     - §12: P1 a P10 respondidas.
   - `docs/budgets-endpoints.md`: sincronizar con los contratos reales.
   - `AGENTS.md` §4: quitar `useBudgetMocks`.
10. **Pulido:** `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] No existen `infra/mock/` ni `useBudgetMocks` en `app/modules/budgets`, `nuxt.config.ts` ni `.env.example`.
- [ ] `grep -rn "BUDGET_VAT_RATE\|PENDING_BUDGET_CLIENT_ID\|in_progress\|finished" app` no devuelve resultados en `budgets`.
- [ ] El catálogo, las categorías y el listado cargan datos del backend real sin errores en consola.
- [ ] El filtro de categorías usa `GET /budgets/catalog/categories` y no tiene la opción «Sin categoría».
- [ ] El filtro de estado envía `status=active` o `status=expired`, y las etiquetas son «En vigor» (verde) y «Caducado» (gris).
- [ ] El formulario empieza con Cliente vacío y sin opción «Pendiente de alta». Sin cliente, el motivo es `noClient`.
- [ ] La tabla de líneas y el PDF no tienen columna «Empaquetado».
- [ ] Salmón 3 × 30 € al 10 % y huevos 2 × 12 € al 4 % dan base 114,00 €, IVA 9,96 € y total 123,96 €, con desglose 4 %: 24,00 / 0,96 / 24,96 y 10 %: 90,00 / 9,00 / 99,00.
- [ ] Un descuento general que deja una línea con neto unitario (redondeado) por debajo de `prices.min` la marca en rojo, igual que el servidor.
- [ ] El resumen del formulario, la vista previa y el PDF muestran el desglose de IVA por tipo.
- [ ] La vista previa y el PDF de un presupuesto del listado usan los importes del detalle: no se recalculan.
- [ ] Con líneas válidas, cliente y comercial, «Guardar» está activo y Ver, Email y PDF están desactivados con el aviso `notSaved`.
- [ ] Al guardar se hace `POST /budgets` con solo los datos del comercial (sin importes) y la respuesta trae `number` con formato `PRE-AAAA-NNNN`.
- [ ] Tras guardar, el formulario queda en solo lectura con el número visible, y Ver, Email y PDF se activan y muestran ese número.
- [ ] «Nuevo presupuesto» vacía la cabecera y las líneas, y deja el formulario editable.
- [ ] El presupuesto guardado aparece en `/budgets` con el mismo número, total y estado «En vigor».
- [ ] Una respuesta 422 `BUDGET_BELOW_MINIMUM_PRICE` o `BUDGET_PRODUCT_NOT_QUOTABLE` muestra el toast y marca en rojo las líneas de `context.productIds`; la marca desaparece al editar o eliminar la línea.
- [ ] Los errores 400 `BUDGET_INVALID` y 422 `BUDGET_CLIENT_NOT_FOUND` o `BUDGET_COMMERCIAL_NOT_FOUND` muestran su toast con el texto de backend.
- [ ] `docs/budgets-flujo-funcional.md` refleja RN-01 retirada, el algoritmo en céntimos, RN-31, RN-32 y RN-33, y ya no menciona mocks ni el 21 % fijo.
- [ ] Claro y oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** una sola spec para lectura, cálculo y guardado. Es una única integración con el mismo contrato y las reglas de cálculo afectan a las tres partes.
- **Sí:** botón «Guardar» explícito. El número lo consume el servidor al guardar, y guardar en cada exportación duplicaría presupuestos.
- **Sí:** el formulario se bloquea tras guardar y ofrece «Nuevo presupuesto». Lo mostrado nunca se desincroniza de lo guardado, y editar no puede generar un duplicado sin querer.
- **No:** dejar el formulario editable e invalidar al editar. Cada cambio posterior crearía otro número.
- **No:** guardar automáticamente al exportar. Un clic en Ver podría consumir un número.
- **Sí:** replicar el algoritmo de backend con `bigint` y céntimos. Es la única forma de coincidir al céntimo y marcar las mismas líneas bajo mínimo.
- **No:** mantener el cálculo actual con decimales y redondear solo al mostrar. Ya no coincide con el IVA por línea del servidor.
- **Sí:** el PDF y la vista previa salen siempre del detalle guardado, sin recalcular (RN-25). Así `buildBudgetDocument` desaparece y hay una sola ruta de construcción del documento.
- **Sí:** categorías de `GET /budgets/catalog/categories` y sin «Sin categoría». Solo hay familias con productos presupuestables, y `none` daría 400.
- **No:** mantener `getFamilies()` para las categorías. Podría mostrar familias sin productos presupuestables.
- **Sí:** quitar la columna «Empaquetado». Siempre es `null` y ocuparía espacio vacío. El DTO conserva el campo por si el ERP lo añade.
- **Sí:** mantener la etiqueta «Máx». El usuario ha decidido no renombrarla. Queda anotado que puede ser mayor que la tarifa y que no se valida.
- **Sí:** mantener `list.pendingClient` como respaldo en el listado, porque el tipo de backend sigue siendo `string | null`.
- **Sí:** RN-01 se marca como retirada y no se renumera, siguiendo el criterio de la SPEC 09 con RN-17.
- **Sí:** las claves i18n de error son el `errorCode` del backend, como ya hace `useBudgetPreview`.

## Risks

| Risk                                                                              | Mitigation                                                                                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| El mínimo del ERP cambia entre que se añade la línea y se guarda (P4)             | El 422 `BUDGET_BELOW_MINIMUM_PRICE` marca las líneas de `context.productIds` y el usuario las corrige antes de reintentar |
| Redondeo distinto al del servidor por un error al portar el algoritmo             | Criterios de aceptación con importes verificados de la guía y comparación del resumen del formulario con el `POST`        |
| El usuario guarda un presupuesto con un dato equivocado y no puede corregirlo     | «Nuevo presupuesto» permite rehacerlo; editar y eliminar quedan en otra spec. Anotado en Out of scope                     |
| Doble clic en «Guardar» crea dos presupuestos                                     | `saving` desactiva el botón y `save` ignora llamadas mientras haya una en curso                                           |
| Sin mocks, el desarrollo local depende de que el backend esté disponible          | La guía confirma que los endpoints existen; el flag `useClaimMocks` de reclamaciones no se toca                           |
| Quedan referencias a `packaging`, `pending` o `in_progress` en componentes o i18n | Criterio con `grep` y `pnpm lint` (TypeScript) detectan los campos y tipos eliminados                                     |

## What is **not** in this spec

- Editar, duplicar o eliminar presupuestos guardados.
- Cliente «Pendiente de alta».
- Validar o renombrar el precio «Máx».
- Filtrar comerciales inactivos o limitar al comercial a sí mismo.
- Mostrar el IVA de cada línea en la tabla de líneas.
- Tests automatizados.
