# SPEC 09 — Formulario de presupuesto: comercial y sin stock

> **Status:** implementado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Date:** 2026-11-05
> **Objective:** Añadir el campo obligatorio Comercial a la cabecera de `/budgets/new`, quitar el ojo del catálogo y eliminar del frontend el stock y su validación.

## Why this spec exists

Negocio ha pedido cuatro ajustes en el formulario de presupuesto:

- Cada presupuesto debe llevar un **comercial** responsable. Hoy no se recoge, y el PDF y el listado (SPEC 08) ya tienen hueco para él.
- El ojo del catálogo de la izquierda sobra: los precios se consultan desde el ojo de cada línea de la tabla, que se mantiene.
- La **validación de stock deja de aplicarse**. Ya no se comprueba si la cantidad supera el stock disponible.
- El **indicador de stock** de debajo del nombre del producto en la tabla desaparece.

Quitar el stock afecta a las reglas RN-17, RN-18 y RN-19, al banner de errores y al bloqueo de exportación de la SPEC 07. Por eso se retira del frontend entero y no solo de la vista. Esta spec depende de la SPEC 08 porque usa el campo `BudgetDocument.commercialName` que esta añade.

## Scope

**In:**

- **Campo Comercial en la cabecera** (`BudgetHeader.vue`):
  - Etiqueta «Comercial» con asterisco rojo, igual que Cliente. Va en segunda posición: Cliente, Comercial, Fecha, Válido hasta y A la atención de.
  - La rejilla pasa de `xl:grid-cols-4` a `xl:grid-cols-5`. `md:grid-cols-2` se mantiene.
  - Componente `BudgetCommercialSelect.vue`, copia del patrón de `BudgetClientSelect.vue`:
    - `USelectMenu` con `by="id"`, `ignore-filter`, buscador y scroll infinito (`useInfiniteScroll` sobre `viewportRef`).
    - Icono `i-lucide-briefcase`, placeholder «Selecciona un comercial» y buscador «Buscar comercial…».
  - Composable `useBudgetCommercialSelect.ts`, copia del patrón de `useBudgetClientSelect.ts`:
    - Llama a `usersRepository().getUsers({ page, limit: 10, role: 'commercial', name })` (`~/modules/users/infra`), es decir, a `GET /users?page=1&limit=10&role=commercial`. `name` solo se envía si hay búsqueda.
    - Usa `useInfinitePagination`, búsqueda con `watchDebounced` de 300 ms y carga al abrir el desplegable por primera vez.
    - No se añade la opción fija «Pendiente de alta».
  - **Valor por defecto** en `useBudgetHeader`:
    - Si el usuario logueado es comercial (`useAuth().isCommercial`), `commercial` empieza con `{ id: user.id, label: user.fullName }` de la sesión.
    - Si es admin, empieza en `null`.
  - El campo no tiene la X de limpiar del tag de Cliente. Se cambia eligiendo otro comercial.
- **Bloqueo de exportación:**
  - `resolveBudgetExportBlockReason` recibe `commercial` y devuelve el motivo nuevo `'noCommercial'`.
  - Prioridad: `noLines` → `hasErrors` → `noClient` → `noCommercial`.
  - Tooltip: «Selecciona un comercial para poder exportar el presupuesto».
- **PDF:** `new.vue` pasa `commercialName: commercial.label` a `buildBudgetDocument`, y el PDF muestra la fila «Comercial» (añadida en la SPEC 08).
- **Catálogo sin ojo:**
  - Se quita `BudgetCatalogPricesPopover` de `BudgetCatalogItem.vue` y se borra `BudgetCatalogPricesPopover.vue`.
  - Se borran las claves i18n `budgets.catalog.showPrices` y `budgets.prices.stock`.
  - El ojo de la tabla (`BudgetLinePricesPopover`) y sus claves `budgets.prices.*` se mantienen.
- **Stock fuera del frontend:**
  - Dominio:
    - `BudgetLine.stock`, `exceedsStock` y `BudgetSummary.overStockIds` desaparecen.
    - `BudgetCatalogProduct.stock` desaparece y `buildBudgetCatalogProduct` deja de mapearlo.
  - `useBudgetLines`:
    - Desaparece `overStockCount`.
    - `hasErrors` pasa a ser `belowMinimumCount > 0`.
  - Componentes:
    - `BudgetLineRow.vue` pierde el badge de stock, el mensaje «Cantidad superior al stock disponible (N)», la prop `overStock` y el color de error del input de cantidad.
    - `BudgetLinesTable.vue` y `BudgetLinesPanel.vue` dejan de pasar el stock.
    - `BudgetErrorsAlert.vue` pierde la prop y la frase `overStockCount`.
    - `new.vue` deja de pasar `over-stock-count`.
  - i18n: se borran `budgets.lines.stock`, `budgets.lines.overStock` y `budgets.errorsAlert.overStock`.
  - Infra:
    - `BudgetCatalogProductDto.stock` **se mantiene**, porque el backend lo sigue enviando, con un comentario de que el frontend lo ignora.
    - `budgetCatalogMock.ts` no cambia.
- **Documentación:** actualizar `docs/budgets-flujo-funcional.md` (ver el paso 8 del plan).
- Verificación de interfaz con el MCP de Playwright, en claro y oscuro, con un usuario admin y otro comercial.

**Out of scope (for future specs):**

- Guardar el presupuesto con su comercial (`POST /budgets`).
- Excluir comerciales inactivos del select: se usa el endpoint tal cual se ha dado.
- Restringir al comercial a elegirse solo a sí mismo.
- Validar el precio máximo (P8).
- Reintroducir el stock como aviso informativo.
- Tests automatizados.

## Data model

```ts
// domain/BudgetCommercialOption.ts
type BudgetCommercialOption = {
  id: string // id del usuario
  label: string // fullName
}

// buildBudgetCommercialOption(user: User /* ~/modules/users/domain */): BudgetCommercialOption
// buildSessionBudgetCommercialOption(user: { id: string; fullName: string }): BudgetCommercialOption

// domain/budgetExport.ts
type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient' | 'noCommercial'

type BudgetExportState = {
  linesCount: number
  hasErrors: boolean
  client: BudgetClientOption | null
  commercial: BudgetCommercialOption | null // nuevo
}
```

Tipos que **pierden** campos:

```ts
// domain/BudgetLine.ts — sin `stock`; se elimina exceedsStock
type BudgetLine = {
  productId: string
  description: string
  packaging: string
  prices: BudgetCatalogPrices
  quantity: number
  price: number
  priceSource: BudgetPriceSource
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
}

// domain/BudgetCatalogProduct.ts — sin `stock`

// domain/budgetCalculations.ts — sin `overStockIds`
type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number
  taxableBase: number
  vat: number
  total: number
  belowMinimumIds: Set<string>
}
```

Conventions:

- `BudgetCatalogProductDto.stock` se mantiene en el contrato con el backend, pero el dominio no lo mapea.
- La cantidad sigue siendo entera ≥ 1 (RN-10) y no tiene límite superior.

## Implementation plan

1. **Catálogo sin ojo:**
   - Quitar `BudgetCatalogPricesPopover` de `BudgetCatalogItem.vue`.
   - Borrar el componente y las claves `catalog.showPrices` y `prices.stock`.
   - Comprobación: el catálogo muestra solo nombre, formato y `+`/check.
2. **Stock fuera del dominio:**
   - Quitar `stock` de `BudgetCatalogProduct` y `BudgetLine`.
   - Quitar `exceedsStock` y `overStockIds`.
   - Dejar el comentario en el DTO.
3. **Stock fuera de la UI:**
   - `useBudgetLines`: sin `overStockCount`, y `hasErrors` solo por mínimo.
   - Props y mensajes de stock fuera de `BudgetLineRow`, `BudgetLinesTable`, `BudgetLinesPanel`, `BudgetErrorsAlert` y `new.vue`.
   - Borrar las claves i18n.
   - Comprobación: una línea con cantidad 9999 no marca error y se puede exportar.
4. **Dominio del comercial:**
   - `domain/BudgetCommercialOption.ts` con sus builders.
   - Motivo `'noCommercial'` en `budgetExport.ts`.
   - i18n: etiqueta, placeholder, buscador y tooltip `export.blockReason.noCommercial`.
5. **Select de comercial:** `useBudgetCommercialSelect.ts` y `BudgetCommercialSelect.vue`.
6. **Cabecera:**
   - `useBudgetHeader` expone `commercial` con el valor por defecto según el rol.
   - `BudgetHeader.vue` añade el campo en segunda posición con `xl:grid-cols-5`.
   - `new.vue` conecta `v-model:commercial`, pasa `commercial` al motivo de bloqueo y `commercialName` al `BudgetDocument`.
   - Verificación MCP intermedia con admin y con comercial.
7. **Verificación MCP completa:** cabecera, select con búsqueda y scroll, bloqueo sin comercial, PDF con comercial, ausencia de stock y claro/oscuro.
8. **Documento funcional:** actualizar `docs/budgets-flujo-funcional.md`:
   - **Resumen en una frase e introducción:** el comercial elige cliente **y comercial**. El sistema solo marca como error las líneas bajo mínimo. Desaparece «o cuya cantidad supere el stock».
   - **§2 Glosario:**
     - Stock: «el backend lo envía, pero el frontend no lo muestra ni lo valida».
     - Nueva entrada «Comercial»: usuario con rol `commercial` responsable del presupuesto.
   - **§3 Actores, rutas y roles:** fila de `GET /users?role=commercial` (ya existe, permitida a `admin` y `commercial`).
   - **§4 Flujo:**
     - Esquema y pasos con el campo Comercial en la cabecera.
     - El catálogo sin ojo.
     - La validación continua solo por precio bajo mínimo.
   - **§5:**
     - Nueva 5.1 bis `GET /users` (ya existe): params `page`, `limit` (10), `role=commercial` y `name` (búsqueda), y campos que consume la UI (`id`, `name`, `surname`, `surname2` → `fullName`, y `pagination.total`).
     - En 5.2, nota sobre `stock`: se recibe, pero se ignora.
   - **§6 Interfaces:**
     - Sin `stock` en `BudgetLine` ni `overStockIds` en `BudgetSummary`.
     - Sin `exceedsStock` en la tabla de funciones.
     - Nuevo `BudgetCommercialOption`.
     - `BudgetExportBlockReason` con `'noCommercial'`.
     - `BudgetHeader` con `commercial`.
   - **§7 Reglas:**
     - **RN-17** se marca como **«Retirada (SPEC 09): la cantidad no se valida contra el stock»**, sin renumerar.
     - **RN-10:** fuera la mención a recortar la cantidad al stock.
     - **RN-11:** queda claro que solo existe el ojo de la línea.
     - **RN-18:** fuera la parte de stock del banner y de la fila.
     - **RN-19:** el backend solo revalida RN-16.
     - Nueva sección 7.1 con **RN-27**: comercial obligatorio, preseleccionado con el usuario logueado si es comercial y vacío si es admin, con búsqueda y scroll de 10 en 10.
     - **RN-28:** sin comercial se bloquean Ver, Email y PDF con el tooltip correspondiente, después de los motivos de la SPEC 07.
   - **§8 Ejemplos:** se quitan los casos «Jamón, cantidad 46» y «Jamón, cantidad 45», y la columna Stock de la tabla de productos.
   - **§9 Errores y estados:**
     - Fuera RN-17.
     - Dentro el fallo de `GET /users`: toast y select vacío; el comercial preseleccionado se mantiene.
   - **§10 Responsabilidades:**
     - Fuera «Detectar líneas por encima del stock».
     - En el guardado futuro, el backend persiste el `commercialId` y no revalida el stock.
   - **§12 Preguntas abiertas:** P3 se marca como «Retirada: el stock ya no se valida».
   - **§13 Anexos:** columna Stock fuera de la semilla y ficheros nuevos del comercial.
9. **Pulido:** `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] La cabecera de `/budgets/new` muestra, en este orden: Cliente *, Comercial *, Fecha, Válido hasta y A la atención de. En pantallas `xl` caben en una fila.
- [ ] Con un usuario comercial, el campo Comercial aparece preseleccionado con su nombre completo.
- [ ] Con un usuario admin, el campo Comercial aparece vacío con el placeholder «Selecciona un comercial».
- [ ] Al abrir el desplegable se hace `GET /users?page=1&limit=10&role=commercial` y se listan los comerciales por nombre completo.
- [ ] Al hacer scroll hasta el final del desplegable se pide la página 2 si hay más resultados.
- [ ] Escribir en el buscador del select, tras 300 ms, pide `GET /users` con `name` y página 1 y sustituye los resultados.
- [ ] Sin comercial y con líneas válidas y cliente, los botones Ver, Email y PDF están desactivados con el tooltip «Selecciona un comercial para poder exportar el presupuesto».
- [ ] Al elegir un comercial los botones se activan, y el PDF muestra la fila «Comercial» con su nombre.
- [ ] Los productos del catálogo de la izquierda no tienen icono de ojo. El `+` y el check siguen funcionando.
- [ ] Las líneas de la tabla mantienen el ojo de precios (Tarifa, Máx, Mín, Moda) y funciona como antes.
- [ ] Debajo del nombre del producto en la tabla no aparece ningún indicador de stock.
- [ ] Poner la cantidad de una línea por encima del stock del producto (p. ej. Jamón con 46) no marca la fila en rojo, no muestra mensaje ni banner y no bloquea la exportación.
- [ ] Una línea por debajo del precio mínimo sigue marcándose en rojo, con banner y bloqueo de exportación.
- [ ] `grep -rn "stock" app/modules/budgets` solo encuentra coincidencias en `infra/dto/BudgetCatalogDto.ts` y `infra/mock/budgetCatalogMock.ts`.
- [ ] `BudgetCatalogPricesPopover.vue` ya no existe.
- [ ] `docs/budgets-flujo-funcional.md` no menciona el stock como validación, RN-17 figura como retirada y existen RN-27 y RN-28.
- [ ] `docs/budgets-flujo-funcional.md` documenta el uso de `GET /users?role=commercial` y el motivo de bloqueo `noCommercial`.
- [ ] Claro y oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** Comercial obligatorio. Todo presupuesto tiene un responsable, y el listado y el PDF lo muestran.
- **Sí:** preseleccionado con el usuario logueado si es comercial. Es el caso habitual y ahorra un clic. El admin lo elige explícitamente.
- **No:** campo opcional. Dejaría presupuestos sin responsable.
- **Sí:** se reutiliza `usersRepository().getUsers` con `role: 'commercial'`, el mismo endpoint de la vista de usuarios. Backend confirma que el rol `commercial` tiene permiso.
- **No:** filtrar por `status=active`. Se usa la URL que ha dado negocio. Si hace falta excluir inactivos, se hará en otra spec.
- **Sí:** el comercial se puede cambiar por otro desde el select, pero no se puede dejar vacío con una X. No tiene sentido vaciar un campo obligatorio que ya viene relleno.
- **Sí:** `noCommercial` va el último en la prioridad de bloqueo. Respeta el orden de la SPEC 07 y añade el motivo nuevo al final.
- **Sí:** el ojo del catálogo desaparece y su componente se borra. El de la línea se mantiene, porque es donde se aplican los precios.
- **Sí:** el stock se elimina de todo el frontend (dominio, UI, i18n, banner y bloqueo), no solo de la vista. Mantener un campo sin uso invita a reintroducir la validación por error.
- **Sí:** `BudgetCatalogProductDto.stock` se mantiene. Es el contrato del backend, y quitarlo del DTO no cambia lo que llega.
- **Sí:** RN-17 se marca como retirada en el documento funcional, sin renumerar el resto. Los tickets y el código que citan RN-18 en adelante siguen siendo válidos.

## Risks

| Risk                                                                  | Mitigation                                                                                              |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| El comercial preseleccionado no está en la primera página de opciones | `USelectMenu` con `by="id"` muestra el `label` del valor actual aunque no esté en `items`               |
| `GET /users` devuelve también comerciales inactivos                   | Aceptado y anotado en Decisions; se filtrará en otra spec si negocio lo pide                            |
| Cinco campos no caben bien en la rejilla en pantallas intermedias     | `md:grid-cols-2` y `xl:grid-cols-5`; se revisa con el MCP en 1280 px y en móvil                         |
| Quedan referencias a `stock` u `overStock` en componentes o i18n      | Criterio de aceptación con `grep`, y `pnpm lint` (TypeScript) detecta las props y los campos eliminados |
| Backend sigue validando el stock al guardar en el futuro              | El documento funcional (RN-17 retirada, §10) deja por escrito que no se debe validar                    |

## What is **not** in this spec

- Guardar el presupuesto con su comercial.
- Filtrar comerciales inactivos o limitar al comercial a sí mismo.
- Validar el precio máximo.
- Volver a mostrar el stock, aunque sea solo informativo.
- Tests automatizados.
