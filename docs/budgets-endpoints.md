# Contrato de endpoints: catálogo de presupuestos (budgets/catalog)

Este documento es la referencia para el equipo de backend. Describe el **endpoint privado** que usa el catálogo de la vista «Generar Presupuesto» (`/budgets/new`):

- `GET /budgets/catalog`: productos con sus precios.

Las categorías del select ya no salen de este contrato: son las **familias de producto** del ERP, servidas por `GET /prospecting-maps/product-families` (ver la sección 3).

El documento se puede leer sin los demás: incluye la autenticación, los errores, la semilla del mock y los tipos TypeScript.

> Las reglas de negocio del presupuesto (cálculo de líneas, descuentos, precio mínimo, IVA y redondeo), con ejemplos numéricos, están en [`docs/budgets-flujo-funcional.md`](./budgets-flujo-funcional.md).

> El selector de cliente de la misma vista usa el endpoint de clientes que ya existe, `GET /prospecting-maps/clients?page&limit&name`. Este contrato no lo cambia.

> **Estado actual:** el frontend funciona con mocks (`public.useBudgetMocks = true`, variable `NUXT_PUBLIC_USE_BUDGET_MOCKS`). Para usar el backend real basta con poner la variable a `false`. La UI no cambia. Hay un `TODO` para quitar el mock (`app/modules/budgets/infra/mock/budgetCatalogMock.ts`) cuando este endpoint exista. **Las familias del select son siempre reales**, también con mocks: por eso, con mocks activos, filtrar por una familia real devuelve una lista vacía (los productos del mock usan ids como `oils`, no UUID).

---

## 1. Contexto general

Un **presupuesto** se arma con productos del catálogo. Por cada producto, el comercial necesita estos precios del ERP:

- Tarifa.
- Máximo.
- Mínimo. Nunca se puede vender por debajo de él.
- Moda, que es el precio que los clientes aceptan más a menudo.

También necesita el descuento ERP por defecto y saber si el producto está en promoción. El endpoint de productos que ya existe (`GET /prospecting-maps/products`) no trae nada de esto, así que hace falta un contrato nuevo.

| Aspecto          | Valor                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------- |
| Ruta privada     | `/budgets/new`; requiere sesión y rol admin/comercial                                    |
| Módulo frontend  | `app/modules/budgets/`                                                                   |
| Base URL         | `NUXT_PUBLIC_API_BASE`                                                                   |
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
| `categoryId`  | `string` | No          | Id de categoría (ver sección 3). Se combina con `description` (AND)                          |

### Orden

1. Primero los productos con `isPromotion: true`.
2. Dentro de cada grupo, por `description` en orden ascendente.

El backend tiene que aplicar este orden. El frontend no reordena, porque perdería la coherencia entre páginas.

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
      "packaging": "garrafa 5L",
      "categoryId": "oils",
      "isPromotion": true,
      "stock": 250,
      "erpDiscount": 10,
      "prices": { "rate": 45, "max": 41.4, "min": 36, "mode": 38.25 }
    }
  ]
}
```

### Campos

| Campo         | Tipo             | Descripción                                                                           |
| ------------- | ---------------- | ------------------------------------------------------------------------------------- |
| `format`      | `string \| null` | Cantidad en la que se vende, visible en el catálogo (`1Kg`, `tarro 350g`)             |
| `packaging`   | `string \| null` | Empaquetado mostrado en la línea del presupuesto (`pieza aprox. 7kg`, `10 botellas`)  |
| `isPromotion` | `boolean`        | Producto en promoción; condiciona el orden                                            |
| `stock`       | `number`         | Unidades disponibles. El frontend lo ignora: la cantidad no se valida contra el stock |
| `erpDiscount` | `number`         | % de descuento ERP por defecto (0–100)                                                |
| `prices.rate` | `number`         | Precio de tarifa (precio por defecto de la línea)                                     |
| `prices.max`  | `number`         | Precio máximo                                                                         |
| `prices.min`  | `number`         | Precio mínimo; ningún neto unitario puede quedar por debajo                           |
| `prices.mode` | `number`         | Precio moda («más aceptado»)                                                          |

### Ejemplo `curl`

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "$NUXT_PUBLIC_API_BASE/budgets/catalog?page=1&limit=20&description=aceite&categoryId=oils"
```

---

## 3. Categorías del catálogo: `GET /prospecting-maps/product-families`

El endpoint `GET /budgets/catalog/categories` **se ha retirado**. El select «Todas las categorías» se rellena con las familias de primer nivel del ERP, que ya existen en el módulo de productos. Es un array directo, sin paginar (≈27), ordenado por nombre. Requiere Bearer y rol `admin` o `commercial`.

```json
[
  { "id": "9b2a6c1e-4d3f-4a8b-9e7d-1f2c3b4a5d6e", "name": "Carnes" },
  { "id": "3de16714-2f14-48df-b4c7-859744f7a16b", "name": "SOSA" }
]
```

- El frontend añade a mano **«Todas las categorías»** (no envía `categoryId`) y **«Sin categoría»** al final (`categoryId=none`).
- Se piden una vez por sesión.
- **Petición a backend:** `GET /budgets/catalog` debe aceptar como `categoryId` el UUID de una familia y el valor `none` (mismo contrato que `familyId` en `GET /prospecting-maps/products`), y `categoryId` de cada producto debe ser el UUID de su familia (o `null` si no tiene).

---

## 3 bis. `GET /budgets` y `GET /budgets/:id` (listado de presupuestos, spec 08)

Los usa el listado `/budgets`. Requieren `Authorization: Bearer <accessToken>` y rol admin o comercial. Mock: `app/modules/budgets/infra/mock/budgetsMock.ts` (25 presupuestos, 600 ms).

### `GET /budgets`

| Param    | Tipo                          | Obligatorio | Descripción                                                                             |
| -------- | ----------------------------- | ----------- | --------------------------------------------------------------------------------------- |
| `page`   | `number`                      | No (1)      | Página, base 1                                                                          |
| `limit`  | `number`                      | No (10)     | Elementos por página                                                                    |
| `search` | `string`                      | No          | Parcial, sin distinguir mayúsculas, sobre `number` y `clientName`. No se envía si vacío |
| `status` | `'in_progress' \| 'finished'` | No          | No se envía con «Todos los estados»                                                     |

Orden: `date` descendente y, si empatan, `number` descendente.

```json
{
  "pagination": { "total": 25, "page": 1, "limit": 10 },
  "items": [
    {
      "id": "25",
      "number": "PRE-2026-0025",
      "clientName": null,
      "date": "2026-10-25",
      "validUntil": "2026-11-01",
      "commercial": { "id": "c1", "fullName": "Laura Martínez" },
      "status": "in_progress"
    }
  ]
}
```

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "$NUXT_PUBLIC_API_BASE/budgets?page=1&limit=10&search=0003&status=in_progress"
```

### `GET /budgets/:id`

Cabecera del listado más `attention`, `lines` (instantánea: sin `prices` ni `stock`) y `generalDiscount`.

```json
{
  "id": "2",
  "number": "PRE-2026-0002",
  "clientName": "Bar La Plaza",
  "date": "2026-10-02",
  "validUntil": "2026-10-09",
  "commercial": { "id": "c2", "fullName": "Carlos Ruiz" },
  "status": "in_progress",
  "attention": "Departamento de compras",
  "lines": [
    {
      "productId": "7",
      "description": "Queso Manchego Curado",
      "packaging": "cuña aprox. 1kg",
      "quantity": 2,
      "price": 22,
      "erpDiscountPercent": 0,
      "discountPercent": 0,
      "discountAmount": 0
    }
  ],
  "generalDiscount": { "percent": 0, "amount": 0 }
}
```

```bash
curl -H "Authorization: Bearer $TOKEN" "$NUXT_PUBLIC_API_BASE/budgets/2"
```

### Errores

Contrato común de `Error.ts`. Con un id desconocido: `404` y `errorCode: "budget.notFound"` («El presupuesto no existe»).

---

## 4. Semilla del mock

`budgetCatalogMock.ts` trae 21 productos y 8 categorías:

- Las categorías son Aceites, Embutidos, Quesos, Conservas, Vinos, Dulces, Frutos Secos y Condimentos.
- Los 4 primeros productos están en promoción y reproducen los valores de los diseños (`references/`):

| Producto                                | Tarifa | Máx   | Mín  | Moda  | Stock | ERP % |
| --------------------------------------- | ------ | ----- | ---- | ----- | ----- | ----- |
| Aceite de Oliva Virgen Extra Premium 5L | 45     | 41.40 | 36   | 38.25 | 250   | 10    |
| Aceite de Oliva Virgen Extra 1L         | 12     | 11.04 | 9.60 | 10.32 | 580   | 0     |
| Jamón Ibérico de Bellota                | 180    | 171   | 150  | 162   | 45    | 0     |
| Chorizo Ibérico                         | 25     | 23.75 | 20   | 22.50 | 320   | 5     |

El mock aplica los filtros, el orden y la paginación descritos arriba. Además simula 600 ms de latencia.

---

## 5. Tipos TypeScript

```ts
type BudgetCatalogQuery = {
  page?: number
  limit?: number
  description?: string
  categoryId?: string
}

type BudgetCatalogPricesDto = { rate: number; max: number; min: number; mode: number }

type BudgetCatalogProductDto = {
  id: string
  reference: string
  description: string
  format: string | null
  packaging: string | null
  categoryId: string
  isPromotion: boolean
  stock: number
  erpDiscount: number
  prices: BudgetCatalogPricesDto
}

type BudgetCatalogDto = {
  pagination: { total: number; page: number; limit: number }
  items: BudgetCatalogProductDto[]
}

// Categorías = ProductFamilyDto de GET /prospecting-maps/product-families
type ProductFamilyDto = { id: string; name: string }
```

---

## 6. Fuera de alcance de este contrato

- Guardar, enviar (WhatsApp o email) y descargar el presupuesto en PDF.
- Refrescar los precios del ERP en tiempo real.
- Dar de alta los clientes «Pendiente de alta».
