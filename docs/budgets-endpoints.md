# Contrato de endpoints: presupuestos (budgets)

Este documento es la referencia técnica de los endpoints privados que usan las vistas de presupuestos: el catálogo y el formulario «Generar Presupuesto» (`/budgets/new`) y el listado (`/budgets`):

- `GET /budgets/catalog`: productos con sus precios.
- `GET /budgets/catalog/categories`: categorías del filtro del catálogo.
- `GET /budgets`: listado de presupuestos.
- `GET /budgets/:id`: detalle con los importes guardados.
- `POST /budgets`: guardar un presupuesto.

El documento se puede leer sin los demás: incluye la autenticación, los errores y los tipos TypeScript.

> Las reglas de negocio del presupuesto (cálculo de líneas, descuentos, precio mínimo, IVA por línea y redondeo), con ejemplos numéricos, están en [`docs/budgets-flujo-funcional.md`](./budgets-flujo-funcional.md). Si los dos documentos discrepan en payloads o query params, **manda este contrato**.

> El selector de cliente de la misma vista usa el endpoint de clientes que ya existe, `GET /prospecting-maps/clients?page&limit&name`, y el de comercial `GET /users?role=commercial`. Este contrato no los cambia.

> **Estado actual:** el frontend usa el **backend real** para todos los endpoints de este documento. Ya no hay mocks de presupuestos. Donde este documento y la guía de backend (`budgets-frontend-api.md`) discrepan, manda la guía: describe lo que el servidor hace.

---

## 1. Contexto general

Un **presupuesto** se arma con productos del catálogo. Por cada producto, el comercial necesita estos datos del ERP:

- Tarifa.
- Ref. alta (`prices.max`; referencia, no se valida).
- Mínimo. Nunca se puede vender por debajo de él.
- Moda, que es el precio que los clientes aceptan más a menudo.
- Tipo de IVA (`vatRate`), precio especial y promociones del cliente (cambio 18).
- Modo de venta (K, C, U) y sus datos de ficha (`unitsPerBox`, `kgPerUnit`).
- Si el producto está en promoción.

| Aspecto          | Valor                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| Ruta privada     | `/budgets` y `/budgets/new`; requieren sesión y rol admin/comercial                      |
| Módulo frontend  | `app/modules/budgets/`                                                                   |
| Base URL         | `NUXT_PUBLIC_API_BASE` (prefijo `/api/v1`)                                               |
| Autenticación    | **Requerida**: `Authorization: Bearer <accessToken>` (`$api` lo inyecta automáticamente) |
| Formato de datos | JSON `camelCase`; importes como `number` en euros con hasta 2 decimales                  |
| Errores          | Contrato común de `app/modules/shared/infra/Error.ts` (`statusCode`, `errorCode`, …)     |

---

## 2. `GET /budgets/catalog`

Devuelve los productos del catálogo de forma paginada. El frontend los pide con **scroll infinito**, 20 por página.

### Query params

| Param         | Tipo     | Obligatorio | Descripción                                                                                  |
| ------------- | -------- | ----------- | -------------------------------------------------------------------------------------------- |
| `page`        | `number` | No (1)      | Página, base 1                                                                               |
| `limit`       | `number` | No (20)     | Tamaño de página                                                                             |
| `description` | `string` | No          | Coincidencia parcial sobre `description`, sin distinguir mayúsculas ni acentos si es posible |
| `categoryId`  | `string` | No          | UUID de una categoría (ver sección 3). Se combina con `description` (AND)                    |
| `clientId`    | `string` | No          | UUID del cliente del presupuesto: añade sus precios especiales y su promoción predeterminada. Solo se envía con un cliente del listado; un cliente inexistente responde `422 BUDGET_CLIENT_NOT_FOUND` |

Cualquier `categoryId` que no sea un UUID responde `400` (por eso no existe la opción «Sin categoría»).

### Orden

1. Primero los productos con `isPromotion: true` (promoción vigente para el cliente).
2. Dentro de cada grupo, por `description` en orden ascendente.

El backend aplica este orden. El frontend no reordena, porque perdería la coherencia entre páginas.

### Respuesta `200 OK`

```json
{
  "pagination": { "total": 21, "page": 1, "limit": 20 },
  "items": [
    {
      "id": "1",
      "reference": "PRS-0001",
      "description": "Aceite de Oliva Virgen Extra Premium 5L",
      "format": "garrafa 5L",
      "packaging": null,
      "categoryId": "9b2a6c1e-4d3f-4a8b-9e7d-1f2c3b4a5d6e",
      "isNew": false,
      "isPromotion": true,
      "stock": 0,
      "vatRate": 10,
      "priceUnit": "kg",
      "saleModes": ["K"],
      "defaultSaleMode": "K",
      "unitsPerBox": 1,
      "kgPerUnit": 2.5,
      "prices": { "rate": 45, "max": 41.4, "min": 36, "mode": 38.25 }
    }
  ]
}
```

### Campos

| Campo             | Tipo                    | Descripción                                                                             |
| ----------------- | ----------------------- | --------------------------------------------------------------------------------------- |
| `format`          | `string \| null`        | Unidad de venta: «Unidad», «Kg» o «Caja»                                                |
| `packaging`       | `string \| null`        | **Siempre `null`.** El frontend lo ignora y no muestra empaquetado                      |
| `categoryId`      | `string \| null`        | UUID de la categoría del producto; `null` si no tiene                                   |
| `isNew`           | `boolean`               | Marca de novedad del ERP                                                                |
| `isPromotion`     | `boolean`               | Tiene una promoción vigente para el cliente; condiciona el orden. `false` con precio especial |
| `stock`           | `number`                | Siempre 0. El frontend lo ignora: la cantidad no se valida contra el stock              |
| `vatRate`         | `number`                | % de IVA del producto (4, 5, 10, 21; hay productos al 0 %). El IVA se calcula por línea |
| `specialPrice`    | `{ price, discountPercent, discountAmount, finalPrice } \| null` | Solo con `clientId`: precio especial vigente. `price` es el precio pactado o `null` si es un descuento sobre `prices.rate` (cambio 19). `finalPrice` = `(price ?? prices.rate) × (1 − discountPercent) − discountAmount`, ya calculado: es el precio propuesto y el mínimo. Sin promociones |
| `defaultPromotionId` | `string \| null`     | Solo con `clientId`: promoción que el cliente tiene siempre (se aplica sin elegir)      |
| `promotions`      | `Promotion[]`           | Promociones vigentes hoy con tramos `{ measure: 'boxes' \| 'units', from, to, price }`   |
| `priceUnit`       | `'kg' \| 'unit'`        | Unidad de los precios: €/Kg en K y €/Ud en C y U                                        |
| `saleModes`       | `('K' \| 'C' \| 'U')[]` | Modos en que se puede vender; el primero es el de por defecto                           |
| `defaultSaleMode` | `'K' \| 'C' \| 'U'`     | Modo con el que se añade la línea                                                       |
| `unitsPerBox`     | `number \| null`        | Unidades por caja de la ficha; `null` si no se conoce (no se ofrece C)                  |
| `kgPerUnit`       | `number \| null`        | Kilos por unidad de la ficha; `null` en algunos productos C y U                         |
| `prices.rate`     | `number`                | Precio de tarifa (precio por defecto de la línea)                                       |
| `prices.max`      | `number`                | Precio máximo de referencia. Puede ser mayor que la tarifa; no se valida                |
| `prices.min`      | `number`                | Precio mínimo de catálogo; con precio especial o promoción aplicada el suelo es el suyo |
| `prices.mode`     | `number`                | Precio moda («más aceptado»)                                                            |

### Modos de venta

Cada línea se vende en un modo. La cantidad que se teclea es siempre un entero y su significado
depende del modo: piezas (K), cajas (C) o unidades (U).

| Modo | Se teclea     | Cajas                 | Unids                 | Kilos                | Multiplica      |
| ---- | ------------- | --------------------- | --------------------- | -------------------- | --------------- |
| K    | piezas        | 0                     | piezas                | piezas × `kgPerUnit` | kilos (€/kg)    |
| C    | cajas enteras | cajas                 | cajas × `unitsPerBox` | unids × `kgPerUnit`  | unidades (€/ud) |
| U    | unidades      | unids ÷ `unitsPerBox` | cantidad              | unids × `kgPerUnit`  | unidades (€/ud) |

- Formato K → solo K. Formato C → C (por defecto) o U. Formato U → U (por defecto) o C.
- Sin `unitsPerBox` no se ofrece el modo C.
- No se admite media caja: en C la cantidad es entera; en U sí puede quedar una caja incompleta.
- Redondeos: cajas a 2 decimales; unidades y kilos a 3 (gramos), mitad hacia arriba.
- El mínimo se compara por kg en K y por unidad en C y U. El suelo de la línea es el precio especial, el precio del tramo de la promoción aplicada (aunque quede por debajo de `prices.min`) o `prices.min`. No hay exención por Dto ERP: ese descuento ya no existe.
- Los productos K sin `kgPerUnit` no salen del catálogo, porque su importe sería 0.

### Ejemplo `curl`

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "$NUXT_PUBLIC_API_BASE/budgets/catalog?page=1&limit=20&description=aceite&categoryId=9b2a6c1e-4d3f-4a8b-9e7d-1f2c3b4a5d6e"
```

---

## 3. `GET /budgets/catalog/categories`

Categorías del filtro del catálogo: solo las familias con productos presupuestables. Es un array directo, sin paginar, ordenado por nombre. Requiere Bearer y rol `admin` o `commercial`.

```json
[
  { "id": "9b2a6c1e-4d3f-4a8b-9e7d-1f2c3b4a5d6e", "name": "Carnes" },
  { "id": "3de16714-2f14-48df-b4c7-859744f7a16b", "name": "SOSA" }
]
```

- El frontend añade a mano **«Todas las categorías»** (no envía `categoryId`). No hay «Sin categoría».
- Se piden una vez por sesión.

```bash
curl -H "Authorization: Bearer $TOKEN" "$NUXT_PUBLIC_API_BASE/budgets/catalog/categories"
```

---

## 4. `GET /budgets` y `GET /budgets/:id` (listado de presupuestos)

Los usa el listado `/budgets`. Requieren `Authorization: Bearer <accessToken>` y rol admin o comercial.

### `GET /budgets`

| Param    | Tipo                    | Obligatorio | Descripción                                                                             |
| -------- | ----------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `page`   | `number`                | No (1)      | Página, base 1                                                                          |
| `limit`  | `number`                | No (10)     | Elementos por página                                                                    |
| `search` | `string`                | No          | Parcial, sin distinguir mayúsculas, sobre `number` y `clientName`. No se envía si vacío |
| `status` | `'active' \| 'expired'` | No          | No se envía con «Todos los estados»                                                     |

Orden: `date` descendente y, si empatan, `number` descendente.

```json
{
  "pagination": { "total": 25, "page": 1, "limit": 10 },
  "items": [
    {
      "id": "25",
      "number": "PRE-2026-0025",
      "clientName": "Bar La Plaza",
      "date": "2026-10-25",
      "validUntil": "2026-11-01",
      "commercial": { "id": "c1", "fullName": "Laura Martínez" },
      "status": "active"
    }
  ]
}
```

El estado `active` / `expired` no se guarda: lo calcula el servidor con `validUntil`. La UI lo muestra como «En vigor» y «Caducado».

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "$NUXT_PUBLIC_API_BASE/budgets?page=1&limit=10&search=0003&status=active"
```

### `GET /budgets/:id`

Cabecera del listado más `attention`, `lines` (instantánea: sin `prices` ni `stock`), `generalDiscount` y los **importes guardados** (`lines[].vatRate`, `subtotal`, `generalDiscountShare`, `taxableBase`, `vat` y `summary`). La vista previa y el PDF los usan sin recalcular.

```json
{
  "id": "2",
  "number": "PRE-2026-0002",
  "clientName": "Bar La Plaza",
  "date": "2026-10-02",
  "validUntil": "2026-10-09",
  "commercial": { "id": "c2", "fullName": "Carlos Ruiz" },
  "status": "expired",
  "attention": "Departamento de compras",
  "lines": [
    {
      "productId": "7",
      "reference": "14687",
      "description": "Queso Manchego Curado",
      "packaging": null,
      "saleMode": "U",
      "quantity": 2,
      "unitsPerBox": 4,
      "boxes": 0.5,
      "units": 2,
      "kilos": 2,
      "priceUnit": "unit",
      "priceSource": "rate",
      "referencePrice": 22,
      "promotion": null,
      "price": 22,
      "discountPercent": 0,
      "discountAmount": 0,
      "vatRate": 4,
      "subtotal": 44,
      "generalDiscountShare": 0,
      "taxableBase": 44,
      "vat": 1.76
    }
  ],
  "generalDiscount": { "percent": 0, "amount": 0 },
  "summary": {
    "linesSubtotal": 44,
    "generalDiscount": 0,
    "taxableBase": 44,
    "vat": 1.76,
    "total": 45.76,
    "vatBreakdown": [{ "vatRate": 4, "taxableBase": 44, "vat": 1.76, "total": 45.76 }]
  }
}
```

| Campo de línea                           | Descripción                                                  |
| ---------------------------------------- | ------------------------------------------------------------ |
| `reference`                              | Referencia ERP del producto                                  |
| `saleMode`, `quantity`                   | Modo (K, C, U) y lo que se tecleó: piezas, cajas o unidades  |
| `unitsPerBox`, `boxes`, `units`, `kilos` | Calculados con la ficha al guardar (sección 2)               |
| `priceUnit`                              | `kg` en K, `unit` en C y U; el precio se muestra €/Kg o €/Ud |
| `vatRate`                                | % de IVA de la línea                                         |
| `subtotal`                               | Importe tras los descuentos de línea, antes del general      |
| `generalDiscountShare`                   | Parte del descuento general que absorbe la línea             |
| `taxableBase`                            | `subtotal − generalDiscountShare`                            |
| `vat`                                    | IVA de la línea, redondeado a céntimos                       |

`summary.vatBreakdown` trae una fila por tipo de IVA, de menor a mayor.

> El detalle **no** incluye el código, NIF ni la dirección del cliente: solo `clientName`. La card de cliente del PDF usa el snapshot del formulario cuando existe; en los PDFs abiertos desde el listado solo se muestra el nombre hasta que el backend añada el cliente al detalle.

```bash
curl -H "Authorization: Bearer $TOKEN" "$NUXT_PUBLIC_API_BASE/budgets/2"
```

---

## 5. `POST /budgets`

Guarda el presupuesto. El servidor le asigna el número `PRE-AAAA-NNNN`, calcula `validUntil` (fecha + 7 días) y el estado, y **recalcula todos los importes**. El frontend **no envía importes**.

### Request (`CreateBudgetCommand`)

```json
{
  "clientId": "3de16714-2f14-48df-b4c7-859744f7a16b",
  "commercialId": "c2",
  "date": "2026-11-08",
  "attention": "Departamento de compras",
  "lines": [
    {
      "productId": "7",
      "saleMode": "U",
      "quantity": 2,
      "price": 22,
      "discountPercent": 0,
      "discountAmount": 0,
      "promotionId": null
    }
  ],
  "generalDiscount": { "percent": 0, "amount": 0 }
}
```

- `date` es `YYYY-MM-DD`.
- `attention` se recorta; si queda vacío, el servidor guarda `null`.
- `lines[].saleMode` es obligatorio (`K`, `C` o `U`) y debe estar en `saleModes` del producto.
- `lines[].quantity` es un entero de 1 a 100.000: piezas (K), cajas (C) o unidades (U).
- `lines[].price` es €/kg en K y €/ud en C y U.
- **Cliente libre:** el frontend mantiene `clientName` en lugar de `clientId`, pero el backend actual lo rechaza con `400 BUDGET_INVALID` (`errors.clientId`). Queda pendiente de soporte del backend.
- Todo número va como número JSON con 2 decimales como máximo.

### Response

El `BudgetDetailDto` completo de la sección 4 (`GET /budgets/:id`), con el `number` asignado y los importes calculados por el servidor.

### Errores

| Status | `errorCode`                    | Cuándo                                                                                                            |
| ------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `400`  | `BUDGET_INVALID`               | El payload incumple el contrato (rangos, formato, líneas vacías…)                                                 |
| `422`  | `BUDGET_CLIENT_NOT_FOUND`      | El cliente ya no existe                                                                                           |
| `422`  | `BUDGET_COMMERCIAL_NOT_FOUND`  | El comercial ya no existe                                                                                         |
| `422`  | `BUDGET_PRODUCT_NOT_QUOTABLE`  | Algún producto ya no se puede presupuestar. `context.productIds` lista cuáles                                     |
| `422`  | `BUDGET_SALE_MODE_NOT_ALLOWED` | Alguna línea usa un modo que el producto no admite. `context.productIds` lista cuáles                             |
| `422`  | `BUDGET_BELOW_MINIMUM_PRICE`   | Alguna línea queda bajo el mínimo de la línea (precio especial, precio de la promoción o `prices.min`). `context.productIds` lista cuáles |
| `422`  | `BUDGET_PROMOTION_NOT_APPLICABLE` | Promoción inexistente, no vigente en la fecha del presupuesto, de otro producto o cliente, o cliente con precio especial. `context.productIds` |
| `422`  | `BUDGET_PROMOTION_NOT_DEFAULT` | Promoción distinta de la predeterminada del cliente. `context.productIds` |

El servidor **revalida el precio mínimo** con los precios vigentes en el momento de guardar, con el suelo de cada línea (precio especial, promoción o `prices.min`). El frontend marca en rojo las líneas de `context.productIds`.

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"clientId":"3de16714-2f14-48df-b4c7-859744f7a16b","commercialId":"c2","date":"2026-11-08","attention":"","lines":[{"productId":"7","quantity":2,"price":22,"discountPercent":0,"discountAmount":0,"promotionId":null}],"generalDiscount":{"percent":0,"amount":0}}' \
  "$NUXT_PUBLIC_API_BASE/budgets"
```

---

## 6. Errores

Contrato común de `Error.ts`. La UI traduce el `errorCode` con i18n (la clave i18n es el propio `errorCode`) y lo muestra en un toast.

| Endpoint               | Status | `errorCode`                                                                                                                                           |
| ---------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /budgets/:id`     | `404`  | `BUDGET_NOT_FOUND` («El presupuesto no existe»)                                                                                                       |
| `GET /budgets/catalog` | `400`  | `categoryId` que no es un UUID                                                                                                                        |
| `POST /budgets`        | `400`  | `BUDGET_INVALID`                                                                                                                                      |
| `POST /budgets`        | `422`  | `BUDGET_CLIENT_NOT_FOUND`, `BUDGET_COMMERCIAL_NOT_FOUND`, `BUDGET_PRODUCT_NOT_QUOTABLE`, `BUDGET_SALE_MODE_NOT_ALLOWED`, `BUDGET_BELOW_MINIMUM_PRICE` |

---

## 7. Tipos TypeScript

```ts
type BudgetCatalogQuery = {
  page?: number
  limit?: number
  description?: string
  categoryId?: string
}

type BudgetCatalogPricesDto = { rate: number; max: number; min: number; mode: number }

type BudgetSaleModeDto = 'K' | 'C' | 'U'
type BudgetPriceUnitDto = 'kg' | 'unit'

type BudgetCatalogProductDto = {
  id: string
  reference: string
  description: string
  format: string | null
  packaging: string | null // siempre null; ignorado por el frontend
  categoryId: string | null
  isNew: boolean
  isPromotion: boolean
  stock: number // siempre 0; ignorado por el frontend
  vatRate: number // % de IVA del producto
  priceUnit: BudgetPriceUnitDto
  saleModes: BudgetSaleModeDto[]
  defaultSaleMode: BudgetSaleModeDto
  unitsPerBox: number | null
  kgPerUnit: number | null
  prices: BudgetCatalogPricesDto
}

type BudgetCatalogDto = {
  pagination: { total: number; page: number; limit: number }
  items: BudgetCatalogProductDto[]
}

// GET /budgets/catalog/categories devuelve un array de:
type BudgetCategoryDto = { id: string; name: string }

type BudgetStatusDto = 'active' | 'expired'

type BudgetListItemDto = {
  id: string
  number: string // 'PRE-2026-0001'
  clientName: string | null
  date: string // 'YYYY-MM-DD'
  validUntil: string // 'YYYY-MM-DD'
  commercial: { id: string; fullName: string }
  status: BudgetStatusDto
}

type BudgetsDto = {
  pagination: { total: number; page: number; limit: number }
  items: BudgetListItemDto[]
}

type BudgetsQuery = {
  page?: number
  limit?: number
  search?: string
  status?: BudgetStatusDto
}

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
  priceSource: 'rate' | 'special' | 'promotion'
  referencePrice: number | null
  promotion: { code: string; description: string; discount: number } | null
  price: number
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

type CreateBudgetCommand = {
  // Uno de los dos, pero el backend actual solo acepta clientId: clientName da 400 BUDGET_INVALID
  clientId?: string
  clientName?: string
  commercialId: string
  date: string // 'YYYY-MM-DD'
  attention: string // se recorta; vacío → el servidor guarda null
  lines: {
    productId: string
    saleMode: BudgetSaleModeDto
    quantity: number
    price: number
    discountPercent: number
    discountAmount: number
    promotionId: string | null // null con predeterminada, precio especial o sin promoción
  }[]
  generalDiscount: { percent: number; amount: number }
}
```

---

## 8. Fuera de alcance de este contrato

- Editar, duplicar o eliminar un presupuesto guardado.
- Enviar el presupuesto por WhatsApp o email desde el servidor.
- Refrescar los precios del ERP en tiempo real.
- Dar de alta clientes «pendientes» (backend lo añadirá más adelante).
- Validar el precio máximo.
