# SPEC 24 — Presupuestos: modos de venta (K, C, U) y nueva maquetación del PDF

> **Status:** Aprobado
> **Depends on:** SPEC 05, SPEC 06, SPEC 07, SPEC 08, SPEC 16
> **Date:** 2026-11-19
> **Objective:** Adaptar el formulario, el cálculo y el PDF a los modos de venta K/C/U del backend real y renovar la cabecera y el pie del PDF con los datos de empresa, los sellos AENOR y el texto de protección de datos.

## Why this spec exists

La guía `budgets-frontend-api.md` se actualizó el 18-nov-2026 con los **modos de venta** (sección 5.3). Cada línea se vende por kilos (K), cajas (C) o unidades (U), y la cantidad que teclea el comercial son piezas, cajas o unidades, no kilos. El catálogo y el detalle ya devuelven los campos nuevos (verificado contra el backend real), pero el frontend sigue calculando `cantidad × precio` sin modo, sin columnas Cajas/Unids/Kilos y sin `saleMode` en el guardado.

Además, el PDF actual solo lleva el logo y una tabla de datos; el cliente quiere la cabecera del ERP (título, datos de empresa, número, fecha, validez, card de cliente, sellos AENOR) y el texto legal de protección de datos al pie de cada página.

## Scope

**In:**

- **Modos de venta (K, C, U):**
  - Catálogo: `priceUnit`, `saleModes`, `defaultSaleMode`, `unitsPerBox`, `kgPerUnit`.
  - Línea: `saleMode`, `priceUnit`, `saleModes`, `unitsPerBox`, `kgPerUnit` y `reference`.
  - Cantidad entera 1–100.000: piezas (K), cajas (C) o unidades (U).
  - Cajas, unidades y kilos calculados desde la ficha; no editables.
  - Precio €/kg en K y €/ud en C y U.
  - Selector de modo solo cuando `saleModes` tiene más de un valor; por defecto `defaultSaleMode`.
  - Al cambiar de modo se conserva la cantidad y el precio vuelve a la tarifa (tag «T»).
  - Cálculo con `billedThousandths` (milésimas): kilos en K, unidades en C y U.
  - Mínimo por kg en K y por unidad en C y U.
  - `saleMode` obligatorio en cada línea del `POST`.
  - Error `BUDGET_SALE_MODE_NOT_ALLOWED` con líneas marcadas en rojo.
- **Detalle y PDF con los importes guardados:** las líneas usan `reference`, `saleMode`, `boxes`, `units`, `kilos`, `priceUnit`, `vatRate` y `subtotal` del servidor; no se recalcula nada.
- **Formulario:** columnas `Ref. | Producto | M | Cant. | Cajas | Unids | Kilos | Precio | IVA% | Dto ERP % | Dto % | Dto € | Importe`.
  - La etiqueta de cantidad es Piezas/Cajas/Unidades según el modo.
  - En K se muestra el aviso «N piezas ≈ X,XXX kg».
  - La tabla pasa a scroll horizontal.
- **PDF (A4 horizontal):**
  - Cabecera de página 1: logo actual, sellos AENOR, «PRESUPUESTO DE VENTA», datos de empresa, número, fecha y validez.
  - Card de cliente a la derecha con los datos disponibles (código, NIF, nombre, razón social, dirección, atención y comercial). Sin filas vacías.
  - Tabla de líneas de 12 columnas: `Ref. | Descripción | M | Cajas | Unids | Kilos | Precio | IVA% | Dto ERP % | Dto % | Dto € | Importe`.
  - Encabezado de tabla repetido en cada página. En páginas 2+ línea compacta con número y cliente.
  - Pie en todas las páginas: «Página X de Y», «Euros» y el texto de protección de datos exacto, con las etiquetas en negrita.
  - Nota de validez de 7 días naturales.
- **Cliente libre:** se mantiene `clientName` en el `POST` por decisión del usuario. **El backend actual lo rechaza con `400 BUDGET_INVALID` (`errors.clientId`)**, así que guardar con cliente libre falla hasta que el backend añada soporte. Queda documentado como pendiente.
- **Precarga del recomendador:** el schema de `useBudgetPreload` incluye los campos nuevos y pasa a `v2`.
- **Documentación:** `docs/budgets-endpoints.md`, `docs/budgets-flujo-funcional.md`, `README.md` y esta spec.

**Out of scope:**

- Editar, duplicar o eliminar presupuestos guardados.
- Añadir el cliente completo al detalle desde el backend (se solicita aparte).
- Enviar el PDF por email desde el servidor (sigue siendo `mailto`).
- Cambiar el diseño del listado o de la vista previa modal.
- Tests automatizados de unidad.

## Data model

```ts
// infra/dto/BudgetCatalogDto.ts
type BudgetSaleModeDto = 'K' | 'C' | 'U'
type BudgetPriceUnitDto = 'kg' | 'unit'

type BudgetCatalogProductDto = {
  // ...
  priceUnit: BudgetPriceUnitDto
  saleModes: BudgetSaleModeDto[]
  defaultSaleMode: BudgetSaleModeDto
  unitsPerBox: number | null
  kgPerUnit: number | null
}

// infra/dto/BudgetsDto.ts
type BudgetDetailLineDto = {
  productId: string
  reference: string
  description: string
  packaging: string | null
  saleMode: BudgetSaleModeDto
  quantity: number
  unitsPerBox: number | null
  boxes: number
  units: number
  kilos: number
  priceUnit: BudgetPriceUnitDto
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
  vatRate: number
  subtotal: number
  generalDiscountShare: number
  taxableBase: number
  vat: number
}

// infra/command/CreateBudgetCommand.ts
type CreateBudgetLineCommand = {
  productId: string
  saleMode: BudgetSaleModeDto
  quantity: number
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
}
```

Dominio:

```ts
type BudgetSaleMode = 'K' | 'C' | 'U'
type BudgetPriceUnit = 'kg' | 'unit'

// BudgetCatalogProduct: + priceUnit, saleModes, defaultSaleMode, unitsPerBox, kgPerUnit
// BudgetLine: + reference, saleMode, saleModes, priceUnit, unitsPerBox, kgPerUnit

// budgetCalculations.ts
calculateBilledThousandths(line): bigint // kilos (K) o unidades (C, U), en milésimas
calculateLineQuantities(line): { boxes; units; kilos } // para pintar en vivo

// BudgetDocument
type BudgetDocumentClient = {
  idClient: number
  name: string
  businessName: string
  cif: string
  address: string
  postalCode: string
  townName: string
  provinceName: string
  phone: string | null
}

type BudgetDocumentLine = {
  reference: string
  description: string
  saleMode: BudgetSaleMode
  boxes: number
  units: number
  kilos: number
  priceUnit: BudgetPriceUnit
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
  vatRate: number
  subtotal: number
}

type BudgetDocument = {
  // ...
  client: BudgetDocumentClient | null
  lines: BudgetDocumentLine[]
}
```

## Cálculo

Réplica de la sección 8 de la guía, con `bigint`:

1. `billed = kilos (K) o unidades (C, U)`, en milésimas.
2. `subtotal = redondear(max(0, precio × billed × (1 − ERP%) × (1 − Dto%) − Dto€))`.
3. Descuento general y reparto por mayor resto, igual que hasta ahora.
4. IVA por línea con su `vatRate`, redondeado a céntimos.
5. Mínimo: `redondear(base × 1000 / billed) < prices.min`.
6. Si `billed = 0` la línea se marca en error y no se puede guardar.

## Modos de venta

| Modo | Se teclea     | Cajas               | Unids               | Kilos              | Multiplica      |
| ---- | ------------- | ------------------- | ------------------- | ------------------ | --------------- |
| K    | piezas        | 0                   | piezas              | piezas × kgPerUnit | kilos (€/kg)    |
| C    | cajas enteras | cajas               | cajas × unitsPerBox | unids × kgPerUnit  | unidades (€/ud) |
| U    | unidades      | unids ÷ unitsPerBox | unidades            | unids × kgPerUnit  | unidades (€/ud) |

- K solo si `saleModes` incluye K (los productos K sin `kgPerUnit` no salen del catálogo).
- C solo si hay `unitsPerBox`; no se admiten medias cajas.
- U admite cajas incompletas (p. ej. 20 ud de 100/caja → 0,20 cajas).
- Cajas a 2 decimales; unidades y kilos a 3, mitad hacia arriba.

## PDF

- A4 horizontal, márgenes 32/32/32/100.
- Cabecera solo en la página 1. Páginas 2+ una línea compacta (`PRESUPUESTO DE VENTA · Nº ... · Cliente ...`).
- Sellos AENOR extraídos del PDF de ejemplo y guardados en `public/`.
- Datos de empresa y texto legal como constantes del módulo PDF.
- El texto legal va en el `footer` de pdfmake para repetirse en todas las páginas.
- El cliente del PDF guardado desde el formulario usa el snapshot del select; desde el listado, solo `clientName` hasta que el backend añada el cliente al detalle.

## Implementation plan

1. Contrato y dominio (DTOs, command, catálogo, línea, documento).
2. Cálculo con milésimas y mínimo por kg/unidad.
3. Formulario (columnas, selector, etiquetas, aviso de kilos, validaciones).
4. Errores de modo y textos.
5. Precarga v2.
6. PDF (assets AENOR, cabecera, card, tabla, pie legal, composable de imágenes).
7. Página de presupuesto (snapshot del cliente y `saleMode` en el command).
8. Documentación y README.
9. `pnpm typecheck`, `pnpm lint` y verificación con Playwright contra el backend real con el usuario admin.

## Acceptance criteria

- [ ] En modo K, 1 pieza de 4 kg a 41,25 €/kg da **165,00 €**; 20 piezas de 0,125 kg a 11,80 €/kg dan **29,50 €**.
- [ ] En modo C, 1 caja de 6 ud a 4,47 €/ud da **26,82 €**.
- [ ] En modo U, 20 ud de 0,42 €/ud con 0,20 cajas y 0,40 kg dan **8,40 €**.
- [ ] El presupuesto de ejemplo (41 líneas, 12 K / 21 C / 8 U) da base **1.671,81 €**; IVA por línea **144,04 €** y total **1.815,85 €** (el ERP da 144,03 porque agrupa el IVA por tipo; mandan la guía y el backend).
- [ ] La tabla del formulario tiene Ref., M, Cajas, Unids, Kilos, IVA% y la unidad del precio; la cantidad se etiqueta Piezas/Cajas/Unidades.
- [ ] Cajas/Unids/Kilos no son editables y se actualizan en vivo.
- [ ] El selector de modo solo aparece con más de un modo; sin `unitsPerBox` no se ofrece C.
- [ ] Cambiar de modo conserva la cantidad y devuelve el precio a la tarifa.
- [ ] El `POST` envía `saleMode` por línea; un 422 de modo marca las líneas de `context.productIds`.
- [ ] Con cliente libre, Guardar devuelve `400 BUDGET_INVALID` (`errors.clientId`) y se muestra el toast; queda pendiente de soporte del backend (decisión del usuario).
- [ ] El PDF tiene la cabecera (logo, AENOR, título, empresa, número, fecha, validez) y la card de cliente solo con datos existentes.
- [ ] El PDF tiene 12 columnas y usa los importes guardados del servidor.
- [ ] El texto legal aparece en todas las páginas sin solaparse y con «Página X de Y».
- [ ] Un presupuesto de 20+ líneas genera 2+ páginas correctamente.
- [ ] `pnpm typecheck` y `pnpm lint` terminan sin errores.
- [ ] El flujo se verifica con Playwright y el usuario admin.

## Decisions

- **Sí:** conservar el cliente libre (`clientName`) aunque la guía no lo liste y el backend actual lo rechace con `400 BUDGET_INVALID`; se mantiene a la espera de soporte del backend.
- **Sí:** al cambiar de modo, conservar la cantidad y reiniciar el precio a la tarifa.
- **Sí:** PDF horizontal con las columnas del ERP más Dto ERP %, Dto %, Dto € e Importe.
- **Sí:** precio unitario con 2 decimales.
- **Sí:** snapshot del cliente desde el formulario para el PDF recién guardado; nombre solo cuando no hay más datos.
- **No:** inventar datos del cliente ni buscar por nombre en el listado.
- **Sí:** usar los sellos AENOR del PDF de ejemplo mientras no haya assets oficiales.

## Risks

| Risk                                                   | Mitigation                                                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| El PDF del listado no puede mostrar NIF/dirección      | Se solicita al backend el cliente en el detalle; mientras tanto, se muestra solo el nombre |
| El pie legal es largo y puede solaparse                | Se prueba con 2+ páginas y se ajusta el margen inferior                                    |
| La tabla de 14 columnas desborda en pantallas pequeñas | Scroll horizontal y `min-w` controlado                                                     |
| Cambio de semántica de cantidad en K                   | Aviso «N piezas ≈ X,XXX kg» y etiqueta Piezas                                              |
| Redondeo del IVA distinto al ERP                       | Se replica la guía y se documenta el céntimo de diferencia                                 |

## What is **not** in this spec

- Editar, duplicar o eliminar presupuestos guardados.
- Cliente completo en el detalle (backend).
- Envío de email con adjunto desde el servidor.
- Tests automatizados de unidad.
