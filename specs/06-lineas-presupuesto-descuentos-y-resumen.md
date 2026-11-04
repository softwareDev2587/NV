# SPEC 06 — Líneas del presupuesto, descuentos y resumen

> **Status:** Aprobado
> **Depends on:** SPEC 05
> **Date:** 2026-11-04
> **Objective:** Permitir añadir productos del catálogo como líneas editables del presupuesto, con precio, descuentos de línea y descuento general, validando línea a línea que ningún producto quede por debajo de su precio mínimo, y mostrar el resumen con IVA y total.

## Why this spec exists

SPEC 05 deja la página con la cabecera y el catálogo, pero sin líneas. Esta spec completa el núcleo del presupuesto (capturas `references/4..12-*.png`). Su regla de negocio principal es que **nunca se puede vender por debajo del precio mínimo**, ni con descuentos de línea ni con el descuento general.

## Scope

**In:**

- Al pulsar `+` en el catálogo se añade una línea. El producto queda atenuado con un check en el catálogo y no se puede volver a añadir.
- Tabla «Líneas del presupuesto» con estas columnas:
  - **PRODUCTO**: nombre, stock en un tag y error inline.
  - **CANT.**: editable, entero ≥ 1.
  - **Empaquetado**: `packaging`.
  - **PRECIO**: tag «T» o «Libre», input numérico y ojo.
  - **DTO ERP %**: editable, con el valor inicial `erpDiscount` del producto.
  - **DTO %**: editable.
  - **DTO €**: editable.
  - **SUBTOTAL**.
  - Papelera.
- Popover del ojo de línea, «Precios ERP (tiempo real)»:
  - Tres botones con importe: Tarifa, Máx y Mín.
  - Debajo, «Precio Moda» con «✓ Más aceptado» y su botón.
  - Al pulsar uno se aplica ese precio a la línea y el popover se cierra.
- Tag de precio: «T» cuando el precio coincide con la tarifa. Con cualquier otro valor (escrito a mano o elegido con Máx, Mín o Moda) muestra «Libre» en otro color.
- La papelera elimina la línea entera, y el producto vuelve a mostrar `+` en el catálogo.
- Descuento general: inputs «Descuento general %» y «Descuento general €», acumulables.
- Validación de precio mínimo línea a línea, con descuentos de línea y descuento general:
  - La fila errónea va en rojo, con el mensaje «Precio por debajo del mínimo permitido».
  - Debajo de las líneas aparece el banner «N línea(s) por debajo del precio mínimo permitido / No se puede descargar ni enviar el presupuesto hasta corregirlas».
  - Si el descuento general es > 0 y hay errores, sus inputs se marcan en rojo con el mensaje «El descuento general está provocando precios bajo mínimo en N línea(s).».
- Validación de stock: si la cantidad supera el stock, el input de cantidad y el tag de stock van en rojo, la fila se marca en rojo con «Cantidad superior al stock disponible (N)» y el banner añade «N línea(s) superan el stock disponible». Es un error que bloquea, igual que el de precio mínimo.
- Resumen con Subtotal líneas, Dto. general (solo si es > 0), Base imponible, IVA (21%) y Total. El Total va en el color primario, o en rojo si hay errores.
- Lógica de cálculo pura en `domain/`, sin dependencias de Nuxt.
- Verificación de interfaz con el MCP de Playwright, reproduciendo los números de las capturas.

**Out of scope (for future specs):**

- Barra inferior con Ver, WhatsApp, Email, PDF y resumen compacto. El banner menciona el bloqueo, pero los botones no existen todavía.
- Guardar o persistir el presupuesto (se pierde al recargar).
- Refresco de precios ERP en tiempo real y el toast «Precios actualizados desde ERP».
- Tests automatizados.

## Data model

```ts
// domain/BudgetLine.ts
type BudgetPriceSource = 'rate' | 'free' // tag «T» | «Libre»

type BudgetLine = {
  productId: string
  description: string
  packaging: string
  stock: number
  prices: BudgetCatalogPrices // { rate, max, min, mode } (SPEC 05)
  quantity: number // entero >= 1, inicial 1
  price: number // inicial prices.rate
  priceSource: BudgetPriceSource // inicial 'rate'
  erpDiscountPercent: number // inicial product.erpDiscount
  discountPercent: number // inicial 0
  discountAmount: number // € por línea, inicial 0
}

// buildBudgetLine(product: BudgetCatalogProduct): BudgetLine
// resolvePriceSource(price, rate): BudgetPriceSource  // 'rate' si price === rate (en céntimos)
// exceedsStock(line): boolean  // quantity > stock

// domain/budgetCalculations.ts
type BudgetGeneralDiscount = { percent: number; amount: number }

type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number
  taxableBase: number
  vat: number
  total: number
  belowMinimumIds: Set<string> // productId de líneas bajo mínimo
  overStockIds: Set<string> // productId de líneas con cantidad > stock
}

const BUDGET_VAT_RATE = 0.21
// calculateLineSubtotal(line): number
// calculateBudgetSummary(lines, generalDiscount): BudgetSummary
```

Fórmulas:

- `lineSubtotal = max(0, price × quantity × (1 − erpDiscountPercent/100) × (1 − discountPercent/100) − discountAmount)`
- `linesSubtotal = Σ lineSubtotal`
- `generalDiscount = min(linesSubtotal, linesSubtotal × percent/100 + amount)`
- Parte del descuento general que corresponde a cada línea: `lineShare = generalDiscount × lineSubtotal / linesSubtotal`
- Neto unitario: `netUnitPrice = (lineSubtotal − lineShare) / quantity`
- Una línea está bajo mínimo si `round(netUnitPrice × 100) < round(prices.min × 100)`.
- `taxableBase = linesSubtotal − generalDiscount`
- `vat = taxableBase × 0.21`
- `total = taxableBase + vat`
- Una línea supera el stock si `quantity > stock`.
- Los importes se redondean a 2 decimales solo al pintarlos (`formatCurrency`).

Validación de inputs (se aplica en el composable):

- Cantidad: entero ≥ 1.
- Precio y descuentos en €: ≥ 0.
- Porcentajes: de 0 a 100.
- Un valor vacío o inválido vuelve al último valor válido.
- No se recorta el precio al mínimo: se permite escribirlo y se marca como error, igual que en el diseño.
- Tampoco se recorta la cantidad al stock: se permite escribirla y se marca como error.

## Implementation plan

1. Dominio:
   - `BudgetLine.ts` (`buildBudgetLine` y `resolvePriceSource`).
   - `budgetCalculations.ts` (`calculateLineSubtotal`, `calculateBudgetSummary` y `BUDGET_VAT_RATE`).
   - Exportarlos desde el barrel.
   - Comprobación manual de las fórmulas con los números de las capturas.
2. `ui/composables/useBudgetLines.ts`:
   - Estado `lines` y `generalDiscount`.
   - `addProduct` (ignora duplicados), `removeLine`, `updateLine(productId, patch)` (con validación y `priceSource` recalculado) y `applyPrice(productId, price)`.
   - Computados `summary`, `addedProductIds`, `belowMinimumCount`, `overStockCount` y `hasErrors`.
3. i18n de líneas, popover, descuento general, resumen y errores en `budgets.es.ts`.
4. `BudgetLinePricesPopover.vue` y `BudgetLinesTable.vue`: columnas, tag T/Libre, inputs, estado de error por fila y papelera.
5. `BudgetGeneralDiscount.vue`, `BudgetSummary.vue` y `BudgetErrorsAlert.vue` (`UAlert`, color error, una frase por tipo de error: mínimo y stock).
6. Montar todo en `BudgetLinesPanel.vue`:
   - Estado vacío si no hay líneas.
   - Si hay líneas: tabla, descuento general, resumen y banner.
   - Instanciar `useBudgetLines` en `app/pages/(dashboard)/budgets/new.vue`.
   - Pasar `addedProductIds` al catálogo y conectar el `add`.
   - Verificación MCP intermedia.
7. Verificación MCP completa y pulido: `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] Pulsar `+` añade la línea con cantidad 1, el precio de tarifa y el tag «T», el ERP % del producto, 0 / 0 en los descuentos, el stock en un tag y el empaquetado.
- [ ] El producto añadido aparece atenuado y con check en el catálogo y no se puede añadir dos veces.
- [ ] Aceite VE Premium 5L (tarifa 45) con DTO ERP 10 % da un subtotal de 40,50 €. Chorizo (25, ERP 5 %) da 23,75 €.
- [ ] Cambiar la cantidad a 3 en una línea de 12 € sin descuentos da 36,00 €.
- [ ] Un DTO € de 2 en una línea de 12 € da 10,00 €, y el subtotal nunca baja de 0.
- [ ] Escribir un precio distinto de la tarifa cambia el tag a «Libre» con otro color. Volver a escribir la tarifa, o pulsar «Tarifa» en el popover, vuelve a «T».
- [ ] El popover de línea muestra Tarifa, Máx y Mín como botones y el Precio Moda con «Más aceptado». Pulsar Máx, Mín o Moda aplica ese precio con el tag «Libre» y cierra el popover.
- [ ] Aceite 5L con DTO ERP 26 % da un subtotal de 33,30 €. Como queda por debajo de 36, la fila se marca en rojo con «Precio por debajo del mínimo permitido» y aparece el banner «1 línea(s)…».
- [ ] Aceite 1L a 9,59 € marca error. A 9,60 € no lo marca.
- [ ] Partiendo de las líneas de 40,05 / 9,60 / 180 / 23,75 (subtotal 253,40 €), un descuento general del 8 %:
  - da Dto. general −20,27 €, Base 233,13 € y IVA 48,96 €;
  - marca en error la línea de 9,60 €;
  - muestra «El descuento general está provocando precios bajo mínimo en 1 línea(s).».
- [ ] Con las mismas líneas, un descuento general de 1,05 € marca en error la línea de 9,60 €.
- [ ] Con las líneas de 40,05 / 100 / 180 / 23,75 (subtotal 343,80 €), un descuento general de 100 €:
  - da Base 243,80 €, IVA 51,20 € y Total 295,00 €;
  - marca 3 líneas en error (todas menos la de 100 €).
- [ ] Con todo el catálogo (subtotal 574,75 €), un descuento general de 100 € marca solo 3 líneas en error (Aceite 5L, Jamón y Chorizo): 100 € pesan un 17,4 % en cada línea y el resto tiene un 20 % de margen sobre el mínimo.
- [ ] Jamón (stock 45) con cantidad 46:
  - marca en rojo la fila, el input de cantidad y el tag de stock;
  - muestra «Cantidad superior al stock disponible (45)»;
  - el banner muestra «1 línea(s) superan el stock disponible» y el Total se pinta en rojo.
- [ ] Con cantidad 45 desaparecen el error de stock y el banner.
- [ ] Con un error de precio mínimo y otro de stock a la vez, el banner muestra las dos frases.
- [ ] Los descuentos generales % y € se suman cuando los dos tienen valor.
- [ ] Con descuento general a 0 no se muestra la fila «Dto. general» del resumen.
- [ ] Con errores (de mínimo o de stock), el Total se pinta en rojo. Sin errores, en el color primario.
- [ ] Al corregir los valores, desaparecen los errores, el banner y el mensaje del descuento general.
- [ ] La papelera elimina la línea y el producto vuelve a mostrar `+` en el catálogo. Al quitar la última línea vuelve el estado vacío.
- [ ] No se aceptan cantidades < 1 ni decimales, ni porcentajes fuera de 0–100, ni importes negativos.
- [ ] Claro y oscuro se ven bien, el viewport móvil no se desborda (la tabla hace scroll horizontal dentro de la card) y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** cantidad editable (entero ≥ 1). El diseño muestra 1, pero un presupuesto necesita cantidades.
- **Sí:** DTO € por línea, no por unidad: `subtotal = precio × cant × (1−ERP%) × (1−Dto%) − Dto€`.
- **Sí:** el tag «T» solo aparece si el precio coincide con la tarifa. Cualquier otro precio, aunque venga de Máx, Mín o Moda, es «Libre».
- **Sí:** los descuentos generales % y € se acumulan (`subtotal × % + €`).
- **Sí:** el descuento general se reparte en proporción al subtotal de cada línea para validar el mínimo, y la validación compara el neto unitario redondeado a céntimos. Reproduce las capturas 9, 10 y 12.
- **Sí (confirmado tras la revisión):** se mantiene el reparto proporcional del Dto. general €. Con más líneas, el mismo importe pesa menos en cada una, así que las líneas con margen suficiente pueden dejar de fallar. Es el comportamiento esperado, no un fallo.
- **Sí (añadido tras la revisión):** una cantidad superior al stock es un error que bloquea, igual que el de precio mínimo. Se permite escribirla y se marca, sin recortar.
- **Sí:** se permite escribir un precio bajo mínimo y se marca como error (no se recorta), como en el diseño. La regla «nunca por debajo del mínimo» se hará cumplir bloqueando las acciones de enviar y descargar en su spec.
- **Sí:** el banner de error incluye ya el texto «No se puede descargar ni enviar…», aunque esas acciones lleguen más adelante.
- **Sí:** IVA fijo del 21 % (`BUDGET_VAT_RATE`), como en el diseño.
- **Sí:** cálculos en funciones puras de `domain/`, para poder probarlas sin Nuxt.
- **Sí:** estado del presupuesto en un composable instanciado en la página. Sin store global, porque solo lo usa esta vista.
- **No:** persistencia ni recuperación del presupuesto al recargar.
- **No:** barra inferior con resumen compacto y acciones.

## Risks

| Risk                                                                     | Mitigation                                                                                                   |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Errores de coma flotante al comparar con el mínimo                       | La comparación se hace en céntimos enteros (`Math.round(x × 100)`)                                           |
| El backend interprete los descuentos de otra forma (orden, reparto)      | Fórmulas documentadas en esta spec y aisladas en `budgetCalculations.ts`                                     |
| Un usuario «vende» bajo mínimo porque aún no existen acciones bloqueadas | Aceptado temporalmente: el presupuesto no se puede enviar ni descargar todavía; el bloqueo llega con su spec |
| La tabla de 9 columnas no cabe en móvil                                  | Scroll horizontal dentro de la card                                                                          |

## What is **not** in this spec

- Ver, WhatsApp, Email, PDF y la barra de resumen inferior.
- Persistencia del presupuesto.
- Precios ERP en tiempo real.
- Tests automatizados.
