# SPEC 25 — Presupuestos: precios especiales, promociones y fin del Dto ERP %

> **Status:** Aprobado
> **Depends on:** SPEC 06, SPEC 16, SPEC 24
> **Date:** 2026-11-20
> **Objective:** Adaptar el catálogo, la línea, el guardado y el PDF de presupuestos a los precios especiales y las promociones del backend (cambios 18 y 19) y eliminar el «Dto ERP %» (cambio 17).

## Why this spec exists

La guía `budgets-frontend-api.md` se actualizó el 20-nov-2026 con dos cambios que afectan al corazón de la línea de presupuesto:

- **Cambio 17.** El Dto ERP % **desaparece**: el ERP no lo aplica en ningún pedido ni presupuesto. El catálogo y el detalle ya no traen `erpDiscount` ni `erpDiscountPercent`, y el body que lo envíe se ignora. Hoy el frontend lo copia a la línea, lo multiplica en el subtotal y lo usa para rebajar el suelo del precio mínimo (RN-16).
- **Cambio 18.** El catálogo admite `clientId` y trae `specialPrice`, `promotions` y `defaultPromotionId`. El precio propuesto de la línea deja de ser siempre la tarifa: puede ser el precio especial del cliente o el precio de un tramo de promoción, y el precio mínimo de la línea cambia con él. `isPromotion` pasa a significar «tiene una promoción vigente para el cliente» y la marca de novedad del ERP pasa a `isNew`.
- **Cambio 19** (misma fecha, añadido tras la primera implementación). `specialPrice.price` puede ser `null`: el precio especial es entonces un **descuento en € o % sobre la tarifa** (`prices.rate`), p. ej. 9,95 − 0,55 € = 9,40. `finalPrice` sigue viniendo calculado y es el que manda. La guía completa además la forma de `specialPrice`: `{ price, discountPercent, discountAmount, finalPrice }`.

Hay una consecuencia de diseño: el precio de referencia y el mínimo de una línea **dependen de la cantidad, el modo, la promoción elegida y el cliente**, así que el cálculo se vuelve una función de la línea (`resolveLineReference`) en lugar de un campo copiado del catálogo.

## Scope

**In:**

- **Eliminar el Dto ERP %** (cambio 17):
  - Se quita de los DTO (`BudgetCatalogProductDto.erpDiscount`, `BudgetDetailLineDto.erpDiscountPercent`), del command, del dominio (`BudgetCatalogProduct`, `BudgetLine`, `BudgetDocumentLine`), del cálculo, del formulario, del PDF, de la precarga y del i18n.
  - El subtotal pasa a `redondear(máx(0, precio × cantidadFacturada × (1 − Dto%) − Dto€))`.
  - El mínimo se compara sin exención: `redondear(base / cantidadFacturada) < minPrice`.
- **Catálogo con cliente:**
  - `BudgetCatalogQuery.clientId` se envía cuando hay cliente del listado y **no se envía** cuando no hay cliente (ni con cliente libre), de modo que el catálogo trae las promociones genéricas.
  - Al cambiar el cliente se recarga el catálogo.
  - Un 422 `BUDGET_CLIENT_NOT_FOUND` del catálogo se muestra con el mapeo de errores existente.
- **Contrato nuevo del catálogo:** `isNew`, `isPromotion` (nueva semántica), `specialPrice` (`{ price: number | null, discountPercent, discountAmount, finalPrice }`, cambio 19), `defaultPromotionId`, `promotions[]` con sus tramos.
- **Detalle del precio especial (cambio 19):** la insignia «Precio especial» de la línea muestra en un tooltip de dónde sale el precio: `Tarifa 9,95 € − 0,55 € = 9,40 €` cuando `price` es `null`, `Precio pactado 9,95 € − 10 % = 8,96 €` con precio pactado y descuento, y `Precio pactado 7,95 €` sin descuentos. Solo se pintan los descuentos mayores que 0.
- **Precio de referencia y mínimo por línea** (sección 5.4 de la guía):
  - Precio especial: gana siempre; precio y mínimo = `specialPrice.finalPrice`; sin promociones.
  - Promoción efectiva = `defaultPromotionId` si existe; si no, la que elija el comercial (o ninguna).
  - Tramo alcanzado: `measure: "boxes"` cuenta cajas = unidades ÷ `unitsPerBox` en **cualquier modo**; `measure: "units"` cuenta unidades (piezas en K); entre varios tramos, el de menor `price`. Precio y mínimo = `price` del tramo.
  - Sin tramo alcanzado: tarifa; mínimo = `prices.min`.
- **Precio automático mientras no se edite a mano:**
  - Cambiar la cantidad recalcula el precio si el origen no es «Libre».
  - Cambiar el modo o la promoción reinicia el precio a la referencia, incluso desde «Libre».
  - Teclear un precio distinto de la referencia pasa la línea a «Libre»; teclear uno igual a la referencia la devuelve al origen automático.
- **Formulario de la línea:**
  - Selector de promoción en la celda de precio (`Sin promoción / 8823 / 8825`) solo cuando no hay `defaultPromotionId`, no hay precio especial y hay promociones.
  - Con predeterminada, etiqueta fija con el código; con precio especial, etiqueta «Precio especial» sin selector.
  - Tags de origen del precio: `T` (tarifa), `P` (promoción), `E` (especial) y `Libre`.
  - La unidad del precio sigue siendo `priceUnit`.
- **Cambio de cliente con líneas:** modal de confirmación; al aceptar se vacían las líneas (y el descuento general) y se recarga el catálogo; al cancelar se restaura el cliente anterior.
- **Insignia «Novedad»** en `BudgetCatalogItem` cuando `isNew`.
- **Etiqueta «Máx» → «Ref. alta»** (cambio 12) en el popover de precios y en `budgets.prices.max`.
- **Guardado:**
  - `CreateBudgetLineCommand.promotionId` (`string | null`): el id elegido por el comercial; `null` con predeterminada, precio especial o sin promoción.
  - Se deja de enviar `erpDiscountPercent`.
  - Errores `BUDGET_PROMOTION_NOT_APPLICABLE` y `BUDGET_PROMOTION_NOT_DEFAULT` con las líneas de `context.productIds` en rojo, igual que `BUDGET_SALE_MODE_NOT_ALLOWED`.
- **Detalle y PDF:**
  - `BudgetDetailLineDto` recibe `priceSource` (`rate | special | promotion`), `referencePrice` (`number | null`) y `promotion` (`{ code, description, discount } | null`).
  - El PDF y su vista previa pasan de 12 a **11 columnas** (sin Dto ERP %) y muestran bajo la descripción la promoción aplicada (`Promoción {code}`) cuando `promotion` no es `null`. Los importes siguen siendo los guardados.
- **Precarga del recomendador:** el schema de `useBudgetPreload` incluye los campos nuevos, quita `erpDiscount` y pasa a `v3`; con la forma completa de `specialPrice` (cambio 19) pasa a `v4`.
- **Documentación:** `docs/budgets-endpoints.md` y `docs/budgets-flujo-funcional.md` (catálogo, línea, RN-06, RN-09, RN-10, RN-16, columnas, command, errores), y esta spec.

**Out of scope (for future specs):**

- Insignia de «Promoción» en el catálogo con `isPromotion`: solo se pinta «Novedad». El orden por promoción lo aplica el backend.
- Mostrar el precio especial en el PDF (solo se muestra la promoción, por decisión del usuario).
- Reaplicar promociones a las líneas ya añadidas al cambiar de cliente (se vacían).
- Cliente libre (`clientName`): se mantiene como en la SPEC 24; el backend sigue sin admitirlo y la guía lo da por inexistente. Sin cambios aquí.
- Cliente completo en el detalle del presupuesto (backend, SPEC 24).
- Editar, duplicar o eliminar presupuestos guardados.
- Tests automatizados de unidad.

## Data model

```ts
// infra/dto/BudgetCatalogDto.ts
type BudgetPromotionTierDto = {
  measure: 'boxes' | 'units'
  from: number
  to: number | null // null = sin máximo
  discountAmount: number
  discountPercent: number
  price: number // tarifa con el descuento del tramo, ya calculada
}

type BudgetPromotionDto = {
  id: string
  code: string // '8825'
  description: string
  validFrom: string // 'YYYY-MM-DD'
  validTo: string // 'YYYY-MM-DD'
  tiers: BudgetPromotionTierDto[]
}

type BudgetSpecialPriceDto = {
  price: number | null // precio pactado; null = descuento sobre prices.rate (cambio 19)
  discountPercent: number // 0–100
  discountAmount: number // €
  finalPrice: number // (price ?? prices.rate) × (1 − discountPercent) − discountAmount, ya calculado
}

type BudgetCatalogProductDto = {
  // ...
  // quitado: erpDiscount
  isNew: boolean
  isPromotion: boolean // ahora: tiene promoción vigente para el cliente
  specialPrice: BudgetSpecialPriceDto | null
  defaultPromotionId: string | null
  promotions: BudgetPromotionDto[]
}

// infra/dto/BudgetsDto.ts
type BudgetDetailLineDto = {
  // ...
  // quitado: erpDiscountPercent
  priceSource: 'rate' | 'special' | 'promotion'
  referencePrice: number | null // null en presupuestos anteriores
  promotion: { code: string; description: string; discount: number } | null
}

// infra/command/CreateBudgetCommand.ts
type CreateBudgetLineCommand = {
  productId: string
  saleMode: BudgetSaleModeDto
  quantity: number
  price: number
  // quitado: erpDiscountPercent
  discountPercent: number
  discountAmount: number
  promotionId: string | null
}

// infra/queries/BudgetCatalogQuery.ts
type BudgetCatalogQuery = {
  // ...
  clientId?: string // solo con cliente del listado
}
```

Dominio:

```ts
// domain/BudgetCatalogProduct.ts: + isNew, specialPrice, defaultPromotionId, promotions; − erpDiscount
// domain/BudgetPromotion.ts: BudgetPromotion, BudgetPromotionTier, BudgetSpecialPrice y sus buildX
// BudgetSpecialPrice = { price: number | null; discountPercent; discountAmount; finalPrice }

// domain/BudgetLine.ts
type BudgetPriceSource = 'rate' | 'promotion' | 'special' | 'free'

type BudgetLine = {
  // ...
  // quitados: erpDiscountPercent, defaultErpDiscountPercent
  specialPrice: BudgetSpecialPrice | null // el cálculo solo usa finalPrice; el resto, el tooltip
  defaultPromotionId: string | null
  promotions: BudgetPromotion[]
  promotionId: string | null // elegida por el comercial
  priceSource: BudgetPriceSource
}

// domain/budgetPricing.ts
type BudgetLineReference = {
  source: 'rate' | 'promotion' | 'special'
  price: number // precio propuesto
  minPrice: number // suelo de la línea
  promotion: BudgetPromotion | null // la aplicada, si hay tramo alcanzado
}
resolveLineReference(line): BudgetLineReference
```

Convenciones:

- `minPrice` no se guarda en la línea: sale siempre de `resolveLineReference`, de modo que sigue a la cantidad, el modo y la promoción.
- El tramo se compara sin coma flotante: las unidades en milésimas contra `from × unitsPerBox` en milésimas (cajas) o contra `from` en milésimas (unidades). Sin `unitsPerBox`, los tramos `boxes` no aplican.
- `budgetCalculations.ts` deja de usar `defaultErpDiscountPercent`; `BudgetLineAmounts` pasa a incluir lo que necesita `resolveLineReference`.

## Implementation plan

1. **Quitar el Dto ERP % de punta a punta (cambio 17).** DTO, command, dominio, `budgetCalculations.ts` (subtotal y mínimo sin exención, `minPrice = prices.min` provisional), `BudgetLineRow.vue`, `BudgetLinesTable.vue`, `useBudgetLines.ts`, `new.vue` (command), `BudgetDocumentLine`, `buildBudgetPdfDefinition.ts` (11 columnas), `useBudgetPdf.ts`, schema de precarga a `v3` e i18n. El formulario y el PDF funcionan sin la columna.
2. **Contrato del catálogo.** DTO y dominio con `isNew`, `specialPrice`, `defaultPromotionId` y `promotions` (nuevo `BudgetPromotion.ts` con sus `buildX`); `clientId` en `BudgetCatalogQuery`. Verificar contra el backend real con un cliente con precio especial la forma exacta de `specialPrice` y completar el DTO. Schema de precarga con los campos nuevos.
3. **Catálogo por cliente.** `useBudgetCatalog` recibe el `clientId` (opcional) y lo manda solo si existe; el catálogo se recarga al cambiar. `new.vue` le pasa el cliente del header.
4. **Cambio de cliente con líneas.** `useBudgetClientGuard` (composable) y `BudgetClientChangeModal.vue`: confirmar → vaciar líneas y descuento general; cancelar → restaurar cliente anterior. Sin líneas, el cambio es inmediato.
5. **Etiquetas e insignias.** «Máx» → «Ref. alta» en `budgets.es.ts` y el popover; insignia «Novedad» en `BudgetCatalogItem.vue` con `isNew`.
6. **Precio de referencia.** `budgetPricing.ts` con `resolveLineReference`; `BudgetLine` con los campos de promoción; `buildBudgetLine` propone `reference.price` y su origen; `calculateBudgetSummary` compara contra `minPrice`.
7. **Precio automático en `useBudgetLines`.** Recalcular por cantidad si el origen no es «Libre»; reiniciar por modo o promoción; `resolvePriceSource` compara contra la referencia; `applyPrice` del popover pasa por la misma regla.
8. **UI de la línea.** Selector de promoción, etiqueta fija de predeterminada, etiqueta «Precio especial» y tags `T/P/E/Libre` en la celda de precio de `BudgetLineRow.vue`; el patch admite `promotionId`.
9. **Guardado y errores.** `promotionId` en el command desde `new.vue`; `BUDGET_PROMOTION_NOT_APPLICABLE` y `BUDGET_PROMOTION_NOT_DEFAULT` en `budgets.es.ts`, en el toast de guardado y en `REJECTED_MESSAGES` de `BudgetLineRow.vue`, con las líneas de `context.productIds` en rojo.
10. **Detalle y PDF.** `priceSource`, `referencePrice` y `promotion` en `BudgetDetailLineDto` y `BudgetDetailLine`; línea `Promoción {code}` bajo la descripción en `buildBudgetPdfDefinition.ts` cuando `promotion` no es `null`.
11. **Documentación.** `docs/budgets-endpoints.md` y `docs/budgets-flujo-funcional.md` según el alcance.
12. **Cambio 19.** `BudgetSpecialPriceDto` y `BudgetSpecialPrice` con `price` (nullable), `discountPercent` y `discountAmount`; `BudgetLine.specialPrice` guarda el objeto y `resolveLineReference` usa `finalPrice`; tooltip de la insignia «Precio especial» en `BudgetLineRow.vue` con sus textos en `budgets.es.ts`; precarga a `v4`; `docs/budgets-endpoints.md` y `docs/budgets-flujo-funcional.md`.
13. **Cierre.** `pnpm typecheck`, `pnpm lint` y verificación con Playwright contra el backend real con el usuario admin.

## Acceptance criteria

Producto 3916 (tarifa 9,95 €/ud, mínimo 7,86, 6 ud/caja), en vigor el 20-nov-2026:

- [ ] Cliente sin precio especial ni predeterminada: la línea muestra el selector «Sin promoción / 8823 / 8825».
- [ ] Con esa línea en modo U: 3 uds → 9,95; 6 uds con 8823 → 7,95; 6 uds con 8825 → 9,70.
- [ ] Con esa línea en modo C: 1 caja y 3 cajas con 8823 → 7,95; con 8825 → 9,70.
- [ ] Con la promoción 8825 elegida, bajar de 6 a 3 uds devuelve el precio a 9,95 y el tag a `T` si el precio no se editó.
- [ ] Cliente con predeterminada 8825: no hay selector, se ve el código fijo y 6 uds dan 9,70.
- [ ] Cliente con precio especial 7,95: se ve «Precio especial», sin selector, y el precio es 7,95 para cualquier cantidad.
- [ ] Cliente con precio especial 9,95 − 10 %: el precio es 8,96.
- [ ] Cliente con descuento de 0,55 € sobre tarifa (`specialPrice.price: null`, `finalPrice: 9.4`): se ve «Precio especial», sin selector; precio y mínimo 9,40 para cualquier cantidad.
- [ ] El tooltip de «Precio especial» dice `Tarifa 9,95 € − 0,55 € = 9,40 €` con `price: null`, `Precio pactado 9,95 € − 10 % = 8,96 €` con descuento en % y `Precio pactado 7,95 €` sin descuentos.
- [ ] Con precio especial 7,95, un precio de 7,94 deja la línea bajo mínimo; 7,95 no.
- [ ] Producto 7212 (39 €/kg, 6 piezas/caja, 8825 con −1 € desde 1 caja o 6 piezas) en modo K: 6 piezas → 38 €/kg; 2 piezas → 39 €/kg.
- [ ] Producto 7209 (tarifa y mínimo 38 €/kg) con la 8825 aplicada a 37 €/kg: la línea no se marca bajo mínimo.
- [ ] Teclear un precio distinto de la referencia pasa el tag a `Libre`; después, cambiar la cantidad no modifica el precio.
- [ ] Cambiar el modo o la promoción de una línea `Libre` reinicia el precio a la referencia.
- [ ] El catálogo sin cliente se pide sin `clientId`; con cliente del listado se pide con `clientId`.
- [ ] Cambiar de cliente con líneas muestra el modal; aceptar vacía las líneas y recarga el catálogo; cancelar deja cliente y líneas como estaban.
- [ ] El `POST` envía `promotionId` por línea (`null` con predeterminada, precio especial o sin promoción) y no envía `erpDiscountPercent`.
- [ ] Un 422 `BUDGET_PROMOTION_NOT_APPLICABLE` o `BUDGET_PROMOTION_NOT_DEFAULT` muestra su toast y marca en rojo las líneas de `context.productIds`.
- [ ] Salmón 3 uds × 30 € al 10 % y huevos 2 uds × 12 € al 4 %, sin descuentos: base 114,00, IVA 9,96 y total 123,96, con desglose 4 % (24,00 / 0,96 / 24,96) y 10 % (90,00 / 9,00 / 99,00).
- [ ] La tabla del formulario no tiene columna ni campo «Dto ERP %».
- [ ] El PDF tiene 11 columnas y muestra `Promoción {code}` bajo la descripción solo en las líneas con `promotion`.
- [ ] El catálogo muestra la insignia «Novedad» solo cuando `isNew` es `true`.
- [ ] El popover de precios dice «Ref. alta» en lugar de «Máx».
- [ ] La precarga del recomendador sigue añadiendo líneas con `STORAGE_KEY = 'nv:budget-preload:v4'`.
- [ ] `pnpm typecheck` y `pnpm lint` terminan sin errores.
- [ ] El flujo se verifica con Playwright y el usuario admin contra el backend real.

## Decisions

- **Sí:** no enviar `clientId` al catálogo cuando no hay cliente (ni con cliente libre); trae las promociones genéricas. Decidido por el usuario.
- **Sí:** vaciar las líneas, previa confirmación, al cambiar de cliente. Evita arrastrar promociones o precios que no valen para el nuevo cliente. Decidido por el usuario.
- **No:** reaplicar promociones a las líneas existentes (no hay endpoint por id; serían N peticiones) ni conservarlas esperando el 422 del servidor.
- **Sí:** recalcular el precio por cantidad mientras el origen no sea «Libre». Se parece al ERP y respeta la edición manual del comercial. Decidido por el usuario.
- **Sí:** modo y promoción reinician el precio incluso desde «Libre», porque cambian la unidad o el origen del precio.
- **Sí:** el selector de promoción vive en la celda de precio. Está donde se ve el efecto y no añade una columna a una tabla que ya hace scroll horizontal. Decidido por el usuario.
- **No:** columna «Promo» ni selector escondido en el popover de precios.
- **Sí:** `minPrice` derivado de `resolveLineReference` y nunca almacenado, para que siga a la cantidad, el modo y la promoción.
- **Sí:** el mínimo con promoción es el precio del tramo aunque quede por debajo de `prices.min` (caso 7209); con precio especial, el propio precio especial.
- **Sí:** «Ref. alta» como nueva etiqueta de «Máx». Decidido por el usuario.
- **Sí:** el PDF muestra la promoción aplicada, no el precio especial; solo se quita la columna Dto ERP %. Decidido por el usuario.
- **Sí:** el criterio de aceptación de la SPEC 24 con 41 líneas (base 1.671,81 €) queda obsoleto: incluía el Dto ERP %. No se recalcula aquí.
- **Sí:** el cliente libre se mantiene como en la SPEC 24; el cambio de la checklist sobre «Pendiente de alta» queda fuera.
- **Sí:** con `specialPrice.price: null` se usa siempre `finalPrice` como precio y mínimo; el frontend no recalcula el descuento sobre la tarifa (cambio 19).
- **Sí:** tooltip en la insignia «Precio especial» con el desglose del precio. Decidido por el usuario.
- **Sí:** `discountPercent` del precio especial se interpreta en 0–100, como el resto de porcentajes de la API. Solo afecta al texto del tooltip; el cálculo usa `finalPrice`.

## Risks

| Risk                                                                                                                | Mitigation                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| El recomendador deja líneas precargadas sin cliente y elegirlo después abre el modal y las vacía                    | El modal avisa de que se vacían las líneas; si resulta molesto se decide en otra spec (p. ej. no pedir confirmación en la primera selección) |
| La escala de `specialPrice.discountPercent` (10 o 0,1) no la fija la guía                                           | Se asume 0–100 como el resto de la API; solo afecta al tooltip. Verificar contra el backend real con un cliente con precio especial en %     |
| Promociones vigentes hoy en el catálogo y en la fecha del presupuesto al guardar pueden diferir (campo `date`)      | El servidor revalida con la fecha del presupuesto: el 422 de promoción marca las líneas en rojo                                              |
| El tramo por cajas depende de `unitsPerBox`; sin él la promoción no aplica y el servidor podría decidir otra cosa   | Sin `unitsPerBox` los tramos `boxes` no aplican; el 422 cubre la discrepancia                                                                |
| Los presupuestos guardados antes del cambio traen `referencePrice: null` y no traen `priceSource` ni `promotion`    | El dominio los tipa como opcionales para el detalle y el PDF no pinta promoción cuando es `null`                                             |
| El popover de precios puede dejar una línea en el origen automático al coincidir con la tarifa y recalcularse luego | Es la misma regla que hoy para `T`: igualar la referencia devuelve al origen automático                                                      |

## What is **not** in this spec

- Insignia de «Promoción» en el catálogo.
- Precio especial en el PDF.
- Reaplicar promociones a líneas existentes al cambiar de cliente.
- Soporte de cliente libre en el backend y cliente completo en el detalle.
- Editar, duplicar o eliminar presupuestos guardados.
- Tests automatizados de unidad.
