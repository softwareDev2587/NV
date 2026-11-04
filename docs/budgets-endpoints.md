# Contrato de endpoints: catálogo de presupuestos (budgets/catalog)

Este documento es la referencia para el equipo de backend. Describe los **dos endpoints privados** que usa el catálogo de la vista «Generar Presupuesto» (`/budgets/new`):

- `GET /budgets/catalog`: productos con sus precios.
- `GET /budgets/catalog/categories`: categorías del catálogo.

El documento se puede leer sin los demás: incluye la autenticación, los errores, la semilla del mock y los tipos TypeScript.

> Las reglas de negocio del presupuesto (cálculo de líneas, descuentos, precio mínimo, stock, IVA y redondeo), con ejemplos numéricos, están en [`docs/budgets-flujo-funcional.md`](./budgets-flujo-funcional.md).

> El selector de cliente de la misma vista usa el endpoint de clientes que ya existe, `GET /prospecting-maps/clients?page&limit&name`. Este contrato no lo cambia.

> **Estado actual:** el frontend funciona con mocks (`public.useBudgetMocks = true`, variable `NUXT_PUBLIC_USE_BUDGET_MOCKS`). Para usar el backend real basta con poner la variable a `false`. La UI no cambia. Hay un `TODO` para quitar el mock (`app/modules/budgets/infra/mock/budgetCatalogMock.ts`) cuando estos endpoints existan.

---

## 1. Contexto general

Un **presupuesto** se arma con productos del catálogo. Por cada producto, el comercial necesita estos precios del ERP:

- Tarifa.
- Máximo.
- Mínimo. Nunca se puede vender por debajo de él.
- Moda, que es el precio que los clientes aceptan más a menudo.

También necesita el stock, el descuento ERP por defecto y saber si el producto está en promoción. El endpoint de productos que ya existe (`GET /prospecting-maps/products`) no trae nada de esto, así que hace falta un contrato nuevo.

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

| Campo         | Tipo             | Descripción                                                                          |
| ------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `format`      | `string \| null` | Cantidad en la que se vende, visible en el catálogo (`1Kg`, `tarro 350g`)            |
| `packaging`   | `string \| null` | Empaquetado mostrado en la línea del presupuesto (`pieza aprox. 7kg`, `10 botellas`) |
| `isPromotion` | `boolean`        | Producto en promoción; condiciona el orden                                           |
| `stock`       | `number`         | Unidades disponibles; la cantidad de una línea no puede superarlo                    |
| `erpDiscount` | `number`         | % de descuento ERP por defecto (0–100)                                               |
| `prices.rate` | `number`         | Precio de tarifa (precio por defecto de la línea)                                    |
| `prices.max`  | `number`         | Precio máximo                                                                        |
| `prices.min`  | `number`         | Precio mínimo; ningún neto unitario puede quedar por debajo                          |
| `prices.mode` | `number`         | Precio moda («más aceptado»)                                                         |

### Ejemplo `curl`

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "$NUXT_PUBLIC_API_BASE/budgets/catalog?page=1&limit=20&description=aceite&categoryId=oils"
```

---

## 3. `GET /budgets/catalog/categories`

Devuelve todas las categorías, sin paginar. Con ellas se rellena el select «Todas las categorías».

### Respuesta `200 OK`

```json
[
  { "id": "oils", "name": "Aceites" },
  { "id": "cured-meats", "name": "Embutidos" }
]
```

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

type BudgetCategoryDto = { id: string; name: string }
```

---

## 6. Fuera de alcance de este contrato

- Guardar, enviar (WhatsApp o email) y descargar el presupuesto en PDF.
- Refrescar los precios del ERP en tiempo real.
- Dar de alta los clientes «Pendiente de alta».
