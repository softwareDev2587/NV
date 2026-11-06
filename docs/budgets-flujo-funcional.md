# Documento funcional: Presupuestos (budgets)

Este documento es la referencia para el equipo de backend y para su agente. Describe el **comportamiento de negocio** de las vistas de presupuestos: el listado (`/budgets`) y «Generar Presupuesto» (`/budgets/new`):

- Los endpoints que consume y sus interfaces.
- El modelo de datos.
- **Todas las reglas de negocio** acordadas en las specs 05, 06, 07, 08 y 09, con ejemplos numéricos verificados.
- El listado de presupuestos y su vista previa en PDF (spec 08).
- El campo Comercial y la retirada del stock (spec 09).

> Este documento se puede leer sin los demás. El contrato técnico detallado de los endpoints nuevos (ejemplos `curl`, semilla del mock) está además en [`docs/budgets-endpoints.md`](./budgets-endpoints.md). Si los dos discrepan en payloads o query params, **manda el contrato**.

> **Estado actual:** el frontend está implementado. El catálogo se sirve con mocks (`public.useBudgetMocks = true`, variable `NUXT_PUBLIC_USE_BUDGET_MOCKS`). Las categorías del catálogo son las **familias de producto reales** (`GET /prospecting-maps/product-families`), también con mocks. Los clientes y los comerciales (`GET /users`) ya usan el endpoint real. Para usar el backend real basta con poner la variable a `false`; la UI no cambia. **El listado (`GET /budgets`) y el detalle (`GET /budgets/:id`) también se sirven con mock.** **Hoy el formulario no guarda el presupuesto**: todos los cálculos y validaciones ocurren en el navegador. Se puede ver, enviar por email y descargar el PDF (spec 07), pero el presupuesto no se persiste: el guardado (`POST /budgets`) llegará en una spec futura (ver la [sección 10](#10-responsabilidades-frontend-vs-backend)).

**Resumen en una frase:** un comercial elige un cliente y un comercial responsable, añade productos del catálogo como líneas editables (cantidad, precio y descuentos), aplica un descuento general y obtiene la base, el IVA y el total. El sistema marca como error, y bloquea la exportación de, cualquier línea cuyo precio neto unitario quede por debajo del precio mínimo.

---

## Índice

1. [Propósito y cómo leer este documento](#1-propósito-y-cómo-leer-este-documento)
2. [Glosario de dominio](#2-glosario-de-dominio)
3. [Actores, rutas y roles](#3-actores-rutas-y-roles)
4. [Flujo de la pantalla](#4-flujo-de-la-pantalla)
5. [Endpoints](#5-endpoints)
6. [Interfaces TypeScript](#6-interfaces-typescript)
7. [Reglas de negocio](#7-reglas-de-negocio)
8. [Ejemplos numéricos verificados](#8-ejemplos-numéricos-verificados)
9. [Errores y estados de la UI](#9-errores-y-estados-de-la-ui)
10. [Responsabilidades frontend vs backend](#10-responsabilidades-frontend-vs-backend)
11. [Mock vs. realidad](#11-mock-vs-realidad)
12. [Preguntas abiertas para backend](#12-preguntas-abiertas-para-backend)
13. [Anexos](#13-anexos)

---

## 1. Propósito y cómo leer este documento

- **Audiencia:** equipo de backend, para implementar los endpoints de catálogo y preparar el futuro guardado del presupuesto. También sirve de referencia para producto y QA.
- **Qué es:**
  - Los contratos que el frontend espera.
  - Las fórmulas exactas de cálculo.
  - Las validaciones que bloquean el presupuesto.
  - Las decisiones cerradas.
- **Qué no es:** no define todavía el endpoint de guardado ni de envío del presupuesto. Esa spec no existe. La sección 10 explica qué tendrá que validar el backend cuando exista.
- **Base:**
  - `specs/05-generar-presupuesto-cabecera-y-catalogo.md`: página, cabecera y catálogo.
  - `specs/06-lineas-presupuesto-descuentos-y-resumen.md`: líneas, descuentos, validaciones y resumen.
  - `specs/08-listado-presupuestos.md`: listado y vista previa.
  - `specs/09-formulario-presupuesto-comercial-y-sin-stock.md`: campo Comercial y retirada del stock.
  - `specs/15-pulido-ux-critique.md`: cabecera en una línea, nombres en dos líneas y estado vacío guiado.
  - La implementación de `app/modules/budgets/`, contrastada con las specs.
- **Convención de identificadores:** las reglas llevan el formato **RN-XX** para poder citarlas en tickets y en código.

---

## 2. Glosario de dominio

| Término                          | Definición                                                                                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Presupuesto**                  | Oferta económica que un comercial prepara para un cliente. Tiene una cabecera (cliente, fechas, contacto), líneas, un descuento general y un resumen. Hoy solo vive en el navegador.                                           |
| **Nº presupuesto** (`number`)    | Identificador legible del presupuesto, con formato `PRE-AAAA-NNNN` (por ejemplo `PRE-2026-0001`). Lo genera el backend; el mock lo simula.                                                                                     |
| **Estado** (`status`)            | `in_progress` («En vigor») o `finished` («Caducado»).                                                                                                                                                                          |
| **Comercial**                    | Usuario con rol `commercial` responsable del presupuesto (`commercial.fullName`). Se elige en la cabecera (RN-27).                                                                                                             |
| **Catálogo**                     | Productos que se pueden presupuestar, con sus precios del ERP. Se sirve desde `GET /budgets/catalog`.                                                                                                                          |
| **Línea**                        | Un producto del catálogo dentro del presupuesto, con cantidad, precio y descuentos propios. **Un producto aparece como máximo una vez** (RN-08).                                                                               |
| **Tarifa** (`prices.rate`)       | Precio de lista del ERP. Es el precio inicial de cada línea.                                                                                                                                                                   |
| **Máximo** (`prices.max`)        | Precio máximo de referencia del ERP. Se puede aplicar a la línea desde el popover. El sistema **no** valida que el precio quede por debajo de él.                                                                              |
| **Mínimo** (`prices.min`)        | Precio mínimo de venta. **Ningún neto unitario puede quedar por debajo** (RN-16). Es la regla de negocio principal.                                                                                                            |
| **Moda** (`prices.mode`)         | Precio que los clientes aceptan más a menudo («Más aceptado»). Se puede aplicar a la línea desde el popover.                                                                                                                   |
| **Stock** (`stock`)              | Unidades disponibles. El backend lo envía, pero el frontend no lo muestra ni lo valida (SPEC 09).                                                                                                                              |
| **Formato** (`format`)           | Cantidad en la que se vende el producto, visible en el catálogo (`botella 1L`, `tarro 350g`).                                                                                                                                  |
| **Empaquetado** (`packaging`)    | Texto de empaquetado que se muestra en la línea del presupuesto (`pieza aprox. 7kg`, `caja 6 botellas`).                                                                                                                       |
| **Promoción** (`isPromotion`)    | Producto destacado. Sale primero en el catálogo (RN-06).                                                                                                                                                                       |
| **Dto ERP %** (`erpDiscount`)    | Descuento por defecto que trae el ERP para el producto (0–100). Se copia a la línea y el comercial lo puede editar.                                                                                                            |
| **Dto %** de línea               | Descuento porcentual adicional que pone el comercial en la línea (0–100).                                                                                                                                                      |
| **Dto €** de línea               | Descuento en euros sobre el **total de la línea**, no por unidad.                                                                                                                                                              |
| **Subtotal de línea**            | Importe de la línea después de sus tres descuentos (RN-13).                                                                                                                                                                    |
| **Descuento general**            | Descuento sobre todo el presupuesto, con una parte en % y otra en €, que se suman (RN-14).                                                                                                                                     |
| **Neto unitario**                | Precio por unidad que paga de verdad el cliente en una línea, tras los descuentos de línea y su parte del descuento general (RN-15). Es el valor que se compara con el mínimo.                                                 |
| **Base imponible / IVA / Total** | Subtotal de líneas menos el descuento general; IVA del 21 % sobre la base; base más IVA (RN-18).                                                                                                                               |
| **Tag «T» / «Libre»**            | Origen del precio de la línea. «T» indica que coincide con la tarifa. «Libre» indica cualquier otro precio, venga del input o de los botones Máx, Mín y Moda (RN-12).                                                          |
| **Cliente «Pendiente de alta»**  | Opción fija «Pendiente de alta (a mi nombre)», seleccionada por defecto. Representa a un cliente que aún no existe en el sistema; el presupuesto queda a nombre del comercial. Es una opción solo del frontend (id `pending`). |

---

## 3. Actores, rutas y roles

| Actor         | Qué hace                                                                                                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Comercial** | Prepara presupuestos en `/budgets/new`.                                                                                           |
| **Admin**     | Mismo acceso que el comercial.                                                                                                    |
| **Backend**   | Sirve clientes, comerciales, catálogo, categorías, listado y detalle. En el futuro guardará el presupuesto y validará sus reglas. |

| Ruta / operación                         | Sesión | Roles                 | Protección en frontend            | Protección esperada en backend      |
| ---------------------------------------- | ------ | --------------------- | --------------------------------- | ----------------------------------- |
| `/budgets`                               | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role` | —                                   |
| `/budgets/new`                           | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role` | —                                   |
| `GET /budgets`                           | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403`        |
| `GET /budgets/:id`                       | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403`        |
| `GET /prospecting-maps/clients`          | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Ya existe                           |
| `GET /users?role=commercial`             | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Ya existe                           |
| `GET /budgets/catalog`                   | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403`        |
| `GET /prospecting-maps/product-families` | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Ya existe (categorías del catálogo) |

Todos los roles con acceso ven todos los presupuestos: el listado no se filtra por usuario.

Sin sesión, la UI redirige a `/login`. Con un rol no permitido, redirige a `/`.

---

## 4. Flujo de la pantalla

### Listado de presupuestos (`/budgets`)

1. La entrada «Presupuestos» del menú abre `/budgets`. La cabecera tiene el botón **«Nuevo presupuesto»**, que lleva a `/budgets/new`.
2. La tabla muestra Nº presupuesto, Cliente, Fecha, Fecha validez, Comercial y Estado, con 10 filas por página y orden por fecha descendente.
3. El buscador filtra por número de presupuesto o nombre de cliente, y el select filtra por estado. Cualquier cambio vuelve a la página 1.
4. Al pulsar una fila, la tabla muestra carga, se pide `GET /budgets/:id`, se genera el PDF y se abre la vista previa. Desde ella se puede descargar el PDF.

### Formulario (`/budgets/new`)

```
┌──────────────────────────── Cabecera ────────────────────────────┐
│ Cliente* ▾  Comercial* ▾  Fecha  Válido hasta  Atención (1 línea)│
└──────────────────────────────────────────────────────────────────┘
┌── Catálogo ──────┐ ┌── Líneas del presupuesto ────────────────────┐
│ Buscar producto  │ │ PRODUCTO │ CANT │ PRECIO (T|Libre) 👁 │ DTO   │
│ [Categoría ▾]    │ │ ERP % │ DTO % │ DTO € │ SUBTOTAL │ 🗑           │
│ ★ promociones    │ │                                              │
│   productos    + │ │ Descuento general %   Descuento general €    │
│   (scroll ∞)     │ │                 Subtotal / Dto / Base / IVA  │
└──────────────────┘ │                 TOTAL                        │
                     │ [Banner de errores bloqueantes]              │
                     └──────────────────────────────────────────────┘
```

1. **Cabecera.**
   - El comercial elige un cliente. Por defecto está «Pendiente de alta (a mi nombre)».
   - Elige el **comercial** responsable. Si el usuario logueado es comercial viene preseleccionado; si es admin, vacío.
   - Puede cambiar la fecha; «Válido hasta» se recalcula solo y se muestra como texto de solo lectura (no es editable).
   - Opcionalmente indica un contacto.
   - Los cinco campos van en una sola línea a partir de 1360 px de ancho; por debajo se reparten en dos columnas.
2. **Catálogo.** Busca por nombre y filtra por categoría (familia de producto del ERP: «Todas las categorías», cada familia y «Sin categoría» al final). El catálogo no tiene ojo de precios: los precios se consultan desde el ojo de cada línea. El `+` añade el producto como línea. Los nombres largos se parten en dos líneas en lugar de truncarse.
3. **Líneas.** Sin líneas, el panel indica cómo empezar y recuerda que el precio mínimo limita el descuento. Edita la cantidad, el precio, el Dto ERP %, el Dto % y el Dto €.
   - El ojo de la línea aplica Tarifa, Máx, Mín o Moda con un clic.
   - La papelera elimina la línea.
4. **Descuento general.** Introduce un % o un importe en €, o ambos.
5. **Resumen.** Muestra el subtotal de líneas, el descuento general (si es mayor que 0), la base imponible, el IVA (21 %) y el total.
6. **Validación continua.** En cada cambio se recalculan los errores: solo el precio bajo mínimo. Si hay errores:
   - las filas afectadas se pintan en rojo;
   - el total se pinta en rojo;
   - aparece un banner: «No se puede descargar ni enviar el presupuesto hasta corregirlas».

---

## 5. Endpoints

Base URL: `NUXT_PUBLIC_API_BASE`. JSON en `camelCase`. Importes como `number` en euros, con hasta 2 decimales. Requieren `Authorization: Bearer <accessToken>`.

### 5.1 `GET /prospecting-maps/clients` (ya existe, no cambia)

Alimenta el select de cliente, que usa scroll infinito y búsqueda.

| Param   | Uso del frontend                                                    |
| ------- | ------------------------------------------------------------------- |
| `page`  | 1, 2, 3… al hacer scroll hasta el final del desplegable             |
| `limit` | Siempre `10`                                                        |
| `name`  | Término de búsqueda (debounce de 300 ms). Si está vacío no se envía |

**Campos que consume la UI:**

- `pagination.total`: para saber si hay más páginas.
- De cada item, `id`, `name` y `townName`. La etiqueta es `"{name} - {townName}"`, o solo `name` si no hay población.

El resto de campos de `ClientDto` se conserva en el dominio, pero esta vista no lo usa.

### 5.1 bis `GET /users` (ya existe, no cambia)

Alimenta el select de comercial, con scroll infinito y búsqueda. Se pide con `role=commercial`.

| Param   | Uso del frontend                                                    |
| ------- | ------------------------------------------------------------------- |
| `page`  | 1, 2, 3… al hacer scroll hasta el final del desplegable             |
| `limit` | Siempre `10`                                                        |
| `role`  | Siempre `commercial`                                                |
| `name`  | Término de búsqueda (debounce de 300 ms). Si está vacío no se envía |

**Campos que consume la UI:** `pagination.total` y, de cada item, `id`, `name`, `surname` y `surname2`, que forman `fullName`. No se filtra por `status`: pueden llegar comerciales inactivos.

### 5.2 `GET /budgets/catalog` (nuevo)

Productos del catálogo con sus precios, paginados. El frontend los pide con scroll infinito, **20 por página**.

| Param         | Tipo     | Obligatorio | Descripción                                                                                       |
| ------------- | -------- | ----------- | ------------------------------------------------------------------------------------------------- |
| `page`        | `number` | No (1)      | Página, base 1                                                                                    |
| `limit`       | `number` | No (20)     | Tamaño de página                                                                                  |
| `description` | `string` | No          | Coincidencia parcial sobre `description`, sin distinguir mayúsculas (y sin acentos si es posible) |
| `categoryId`  | `string` | No          | Id de categoría. Se combina con `description` (AND)                                               |

El frontend **no envía** los parámetros vacíos. La opción «Todas las categorías» equivale a no enviar `categoryId`. La opción «Sin categoría» envía `categoryId=none`. Los demás valores son el UUID de una familia.

**Orden obligatorio (RN-06):** primero `isPromotion: true`; dentro de cada grupo, `description` en orden ascendente. **Lo aplica el backend.** El frontend no reordena, porque rompería la coherencia entre páginas.

**Respuesta `200 OK`:**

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

| Campo         | Tipo             | Descripción                                                                         |
| ------------- | ---------------- | ----------------------------------------------------------------------------------- |
| `id`          | `string`         | Identificador estable del producto. Es la clave de la línea: un producto, una línea |
| `reference`   | `string`         | Referencia interna o del ERP                                                        |
| `description` | `string`         | Nombre visible                                                                      |
| `format`      | `string \| null` | Cantidad de venta, visible en el catálogo. `null` se muestra vacío                  |
| `packaging`   | `string \| null` | Empaquetado mostrado en la línea. `null` se muestra vacío                           |
| `categoryId`  | `string`         | Id de la categoría (sección 5.3)                                                    |
| `isPromotion` | `boolean`        | Producto en promoción; condiciona el orden                                          |
| `stock`       | `number`         | Unidades disponibles. Se recibe, pero el frontend lo ignora (SPEC 09)               |
| `erpDiscount` | `number`         | % de descuento ERP por defecto (0–100)                                              |
| `prices.rate` | `number`         | Tarifa; es el precio inicial de la línea                                            |
| `prices.max`  | `number`         | Precio máximo de referencia                                                         |
| `prices.min`  | `number`         | Precio mínimo; ningún neto unitario puede quedar por debajo (RN-16)                 |
| `prices.mode` | `number`         | Precio moda («más aceptado»)                                                        |

**Coherencia esperada de los datos.** El frontend no la valida, pero se recomienda que el backend la garantice:

- `min ≤ mode ≤ max ≤ rate`.
- Todos los precios ≥ 0.
- `0 ≤ erpDiscount ≤ 100`.

En los datos de los diseños el máximo es menor que la tarifa (por ejemplo, tarifa 45 y máximo 41,40).

### 5.3 Categorías: `GET /prospecting-maps/product-families` (ya existe)

`GET /budgets/catalog/categories` se ha retirado. Las categorías son las familias de primer nivel del ERP, sin paginar, ordenadas por nombre. Se piden una vez por sesión.

```json
[
  { "id": "9b2a6c1e-4d3f-4a8b-9e7d-1f2c3b4a5d6e", "name": "Carnes" },
  { "id": "3de16714-2f14-48df-b4c7-859744f7a16b", "name": "SOSA" }
]
```

El frontend añade «Todas las categorías» (sin `categoryId`) y «Sin categoría» (`categoryId=none`). Se pide a backend que `GET /budgets/catalog` acepte esos valores y devuelva en `categoryId` el UUID de la familia.

### 5.5 `GET /budgets` (nuevo)

Listado paginado de presupuestos, **10 por página**, ordenado por `date` descendente (y `number` descendente si empatan).

| Param    | Tipo                          | Obligatorio | Descripción                                                                                               |
| -------- | ----------------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `page`   | `number`                      | No (1)      | Página, base 1                                                                                            |
| `limit`  | `number`                      | No (10)     | Elementos por página                                                                                      |
| `search` | `string`                      | No          | Coincidencia parcial, sin distinguir mayúsculas, sobre `number` y `clientName`. No se envía si está vacío |
| `status` | `'in_progress' \| 'finished'` | No          | No se envía con «Todos los estados»                                                                       |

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

### 5.6 `GET /budgets/:id` (nuevo)

Detalle del presupuesto: la cabecera del listado más las líneas y el descuento general. Se pide solo al abrir la vista previa. Las líneas son una instantánea guardada: no traen `prices` ni `stock`.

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

Con un id desconocido responde `404` con `errorCode: "budget.notFound"` («El presupuesto no existe»).

### 5.4 Contrato común de errores

Es el mismo de todo el proyecto (`app/modules/shared/infra/Error.ts`):

```ts
type Error = {
  statusCode: number
  timestamp: string
  path: string
  method: string
  message: string
  errorCode: string // la UI lo traduce con i18n y lo muestra en un toast
}
```

Si falla cualquiera de estos endpoints, la UI muestra un toast con el `errorCode` traducido y conserva lo que ya hubiera cargado. En la primera carga, la lista queda vacía.

---

## 6. Interfaces TypeScript

### 6.1 Contrato con el backend (DTOs y queries)

Ficheros en `app/modules/budgets/infra/` y `app/modules/clients/infra/`.

```ts
// Query de GET /budgets/catalog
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

type ProductFamilyDto = { id: string; name: string } // categorías del catálogo

// Ya existente: GET /prospecting-maps/clients
type ClientsQuery = {
  page?: number
  limit?: number
  name?: string /* y otros filtros no usados aquí */
}

type ClientDto = {
  id: string
  idClient: number
  name: string
  businessName: string
  billingVolume12m: number | null
  cif: string
  phone: string | null
  postalCode: string
  countryName: string
  provinceName: string
  townName: string
  address: string
  type: string | null
}

type ClientsDto = {
  pagination: { total: number; page: number; limit: number }
  items: ClientDto[]
}
```

**Listado y detalle (spec 08)**, en `infra/dto/BudgetsDto.ts` y `infra/queries/BudgetsQuery.ts`:

```ts
type BudgetStatusDto = 'in_progress' | 'finished'

type BudgetListItemDto = {
  id: string
  number: string // 'PRE-2026-0001'
  clientName: string | null // null = «Pendiente de alta»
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
  search?: string
  status?: BudgetStatusDto
}
```

### 6.2 Modelo de dominio del presupuesto (frontend)

Ficheros en `app/modules/budgets/domain/`. Hoy no viaja al backend, pero es la referencia para diseñar el futuro endpoint de guardado.

```ts
// Cliente del presupuesto: uno real o la opción fija «Pendiente de alta»
type BudgetClientOption =
  | { id: 'pending'; type: 'pending'; label: string }
  | { id: string; type: 'client'; label: string; client: Client }

// Comercial responsable del presupuesto
type BudgetCommercialOption = { id: string; label: string } // label = fullName

type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient' | 'noCommercial'

// Cabecera: tipo ilustrativo. En el código son refs sueltas de useBudgetHeader()
type BudgetHeader = {
  client: BudgetClientOption | null // obligatorio; null si se quita con la X
  commercial: BudgetCommercialOption | null // obligatorio; ver RN-27
  date: string // 'YYYY-MM-DD', hoy por defecto
  validUntil: string // 'YYYY-MM-DD', date + 7 días (calculado, no editable)
  attention: string // «A la atención de», opcional
}

type BudgetPriceSource = 'rate' | 'free' // tag «T» | «Libre»

type BudgetLine = {
  productId: string
  description: string
  packaging: string
  prices: { rate: number; max: number; min: number; mode: number }
  quantity: number // entero >= 1; inicial 1
  price: number // >= 0; inicial prices.rate
  priceSource: BudgetPriceSource // inicial 'rate'
  erpDiscountPercent: number // 0–100; inicial erpDiscount del producto
  discountPercent: number // 0–100; inicial 0
  discountAmount: number // € sobre el total de la línea, >= 0; inicial 0
}

type BudgetGeneralDiscount = {
  percent: number // 0–100
  amount: number // € >= 0
}

type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number // importe en € efectivamente aplicado
  taxableBase: number
  vat: number
  total: number
  belowMinimumIds: Set<string> // productId de líneas bajo mínimo
}

const BUDGET_VAT_RATE = 0.21
```

**Dominio del listado (spec 08)**, en `domain/Budget.ts`:

```ts
type BudgetStatus = 'in_progress' | 'finished'
type BudgetListItem = {
  id
  number
  clientName: string | null
  date
  validUntil
  commercial
  status
}
type Budgets = { budgets: BudgetListItem[]; pagination: { total; page; limit } }
type BudgetDetailLine = Omit<BudgetDetailLineDto, 'packaging'> & { packaging: string } // null → ''
type BudgetDetail = BudgetListItem & {
  attention: string | null
  lines: BudgetDetailLine[]
  generalDiscount: BudgetGeneralDiscount
}
```

`BudgetDocument` (el documento que se exporta a PDF) gana `number: string | null` y `commercialName: string | null`. Desde el formulario, `number` vale `null` y `commercialName` es el comercial elegido.

Funciones puras, sin dependencias de Nuxt, en `domain/BudgetLine.ts` y `domain/budgetCalculations.ts`:

| Función                                    | Qué hace                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------- |
| `buildBudgetLine(product)`                 | Crea la línea con los valores iniciales (RN-09)                                 |
| `resolvePriceSource(price, rate)`          | `'rate'` si el precio es igual a la tarifa en céntimos; si no, `'free'` (RN-12) |
| `calculateLineSubtotal(line)`              | Subtotal de la línea (RN-13)                                                    |
| `calculateBudgetTotals(subtotal, general)` | Descuento general, base, IVA y total (RN-14 y RN-20)                            |
| `calculateBudgetSummary(lines, general)`   | Resumen completo, con los conjuntos de líneas en error                          |
| `toCents(value)`                           | `Math.round(value × 100)`, usado en todas las comparaciones                     |

---

## 7. Reglas de negocio

### 7.1 Cabecera

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-01** | **Cliente obligatorio.** Por defecto se selecciona la opción fija «Pendiente de alta (a mi nombre)», que siempre es la primera del select. Sirve para presupuestar a un cliente que aún no está dado de alta: el presupuesto queda a nombre del comercial. La X de su tag deja el cliente vacío. El alta del cliente pendiente queda fuera de alcance.                                  |
| **RN-02** | **Búsqueda de clientes** por `name`, con un debounce de 300 ms. Cada búsqueda vuelve a la página 1 y sustituye los resultados. La opción «Pendiente de alta» sigue siendo la primera. El scroll pide páginas de 10.                                                                                                                                                                     |
| **RN-03** | **Fecha** por defecto hoy (hora local). Se puede editar.                                                                                                                                                                                                                                                                                                                                |
| **RN-04** | **Válido hasta** = fecha + **7 días naturales**. Se calcula siempre y no se puede editar. Cruza meses y años (28/12/2026 → 04/01/2027).                                                                                                                                                                                                                                                 |
| **RN-05** | **A la atención de**: texto libre opcional.                                                                                                                                                                                                                                                                                                                                             |
| **RN-27** | **Comercial obligatorio.** Se elige en la cabecera con un select con búsqueda (`name`, debounce de 300 ms) y scroll de 10 en 10 sobre `GET /users?role=commercial`. Viene preseleccionado con el usuario logueado si es comercial y vacío si es admin. No tiene X para vaciarlo: se cambia eligiendo otro.                                                                              |
| **RN-28** | **Sin comercial no se exporta.** Ver, Email y PDF quedan desactivados con el tooltip «Selecciona un comercial para poder exportar el presupuesto», y el mismo motivo se muestra siempre como aviso visible sobre la barra de acciones (el tooltip solo aparece con el ratón, no en táctil) Es el último motivo en la prioridad: sin líneas → con errores → sin cliente → sin comercial. |

### 7.2 Catálogo

| Id        | Regla                                                                                                                                                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-06** | **Orden:** primero las promociones y después el resto, cada grupo por `description` ascendente. Lo garantiza el backend en todas las páginas.                                                                                                   |
| **RN-07** | **Filtros:** `description`, parcial y sin distinguir mayúsculas, combinado (AND) con `categoryId`. Al cambiar un filtro el frontend espera 300 ms, vuelve a la página 1 y descarta las respuestas obsoletas. Páginas de 20 con scroll infinito. |
| **RN-08** | **Un producto solo puede estar una vez en el presupuesto.** Una vez añadido, el catálogo lo muestra atenuado y con check en lugar de `+`. Si se elimina la línea, vuelve a poder añadirse.                                                      |

### 7.3 Líneas

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-09** | **Valores iniciales de una línea:** cantidad 1, precio = tarifa (tag «T»), Dto ERP % = `erpDiscount` del producto, Dto % = 0, Dto € = 0.                                                                                                                                                                                                                          |
| **RN-10** | **Rangos válidos:** cantidad entera ≥ 1; precio ≥ 0; Dto € ≥ 0; Dto ERP % y Dto % entre 0 y 100. Un valor fuera de rango, decimal en la cantidad o vacío **no se aplica**: el campo vuelve a su último valor válido al salir de él. El precio no se recorta al mínimo: se permite escribirlo y se marca como error (RN-16). La cantidad no tiene límite superior. |
| **RN-11** | **Precios rápidos:** el ojo de la línea (el único que existe: el catálogo no tiene) ofrece Tarifa, Máx, Mín y Moda («Más aceptado»). Al pulsar uno se aplica ese precio y el popover se cierra.                                                                                                                                                                   |
| **RN-12** | **Tag de precio:** «T» si `round(price × 100) === round(rate × 100)`. En cualquier otro caso es «Libre», aunque el precio venga de Máx, Mín o Moda. Si se vuelve a escribir la tarifa, o se pulsa «Tarifa», el tag vuelve a «T». El tag es informativo: no bloquea nada.                                                                                          |
| **RN-13** | **Subtotal de línea.** Los descuentos se aplican **en cascada**, no se suman. El Dto € se resta del **total de la línea**, no por unidad. El resultado nunca es negativo:<br>`lineSubtotal = max(0, price × quantity × (1 − erpDiscountPercent/100) × (1 − discountPercent/100) − discountAmount)`                                                                |

### 7.4 Descuento general

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-14** | **El % y el € se suman** y el total nunca supera el subtotal de líneas:<br>`linesSubtotal = Σ lineSubtotal`<br>`generalDiscount = min(linesSubtotal, linesSubtotal × percent/100 + amount)`<br>Rangos: % entre 0 y 100; € ≥ 0. Igual que en las líneas, un valor inválido vuelve al último válido.                                                                                                                                                                                                                                              |
| **RN-15** | **Reparto proporcional** para validar el mínimo. Cada línea absorbe una parte del descuento general proporcional a su subtotal:<br>`lineShare = generalDiscount × lineSubtotal / linesSubtotal` (0 si `linesSubtotal = 0`)<br>`netUnitPrice = (lineSubtotal − lineShare) / quantity`<br>**Consecuencia confirmada:** un mismo importe en € pesa menos cuanto mayor es el presupuesto. Por eso, al añadir líneas, algunas pueden dejar de estar en error (ver la sección 8.4). Con el % no pasa: el porcentaje que pesa en cada línea no cambia. |

### 7.5 Validaciones que bloquean

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-16** | **Nunca se vende por debajo del mínimo.** Una línea está en error si `round(netUnitPrice × 100) < round(prices.min × 100)`. La comparación se hace en céntimos enteros, para evitar errores de coma flotante: 9,60 € con mínimo 9,60 € es válido; 9,59 € no. Cuentan todos los descuentos: ERP %, Dto %, Dto € y la parte del descuento general.                                                                                                                                                                                                                                                                       |
| **RN-17** | **Retirada (SPEC 09): la cantidad no se valida contra el stock.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **RN-18** | **Efecto de los errores en la UI:**<br>• **Fila en error:** fondo rojo y subtotal en rojo. Si es por mínimo, el input de precio va en rojo y se muestra «Precio por debajo del mínimo permitido».<br>• **Banner:** «N línea(s) por debajo del precio mínimo permitido», más «No se puede descargar ni enviar el presupuesto hasta corregirlas».<br>• **Descuento general:** si es mayor que 0 y hay líneas bajo mínimo, sus inputs se marcan en rojo y aparece «El descuento general está provocando precios bajo mínimo en N línea(s).».<br>• **Total:** en rojo si hay cualquier error; si no, en el color primario. |
| **RN-19** | **Los errores no impiden editar**, pero bloquean Ver, Email y PDF (spec 07). **El backend deberá revalidar RN-16 al guardar** (sección 10).                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### 7.6 Resumen

| Id        | Regla                                                                                                                                                                                                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-20** | `taxableBase = linesSubtotal − generalDiscount`<br>`vat = taxableBase × 0.21` (**IVA fijo del 21 %**, como en el diseño)<br>`total = taxableBase + vat`                                                                                                                                       |
| **RN-21** | **Redondeo:** los cálculos se hacen sin redondear y los importes se redondean a 2 decimales **solo al mostrarlos** (formato es-ES y €, por ejemplo «1.234,50 €»). Así se reproducen los diseños, pero la suma mostrada puede no cuadrar por 1 céntimo (sección 8.3 y la pregunta abierta P2). |
| **RN-22** | La fila «Dto. general» solo se muestra si el descuento general es mayor que 0, y en negativo (por ejemplo «−20,27 €»).                                                                                                                                                                        |

### 7.7 Listado

| Id        | Regla                                                                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-23** | La búsqueda (debounce de 300 ms) filtra por número de presupuesto o cliente. El select filtra por estado. Cualquier cambio de filtro vuelve a la página 1. Se muestran 10 presupuestos por página.                                                      |
| **RN-24** | El estado «En vigor» se pinta en verde (`success`) y «Caducado» en gris (`neutral`), ambos `subtle`. Solo cambian los textos: el contrato sigue siendo `in_progress` / `finished`.                                                                      |
| **RN-25** | El PDF del listado se construye con el detalle y recalcula el resumen con RN-13, RN-14 y RN-20. **No** se revalida el mínimo: el presupuesto ya está hecho.                                                                                             |
| **RN-26** | El PDF añade las filas «Nº presupuesto» y «Comercial», que solo aparecen si tienen valor. El nombre de fichero antepone el número en slug: `presupuesto-pre-2026-0001-{cliente}-{fecha}.pdf`.                                                           |
| **RN-29** | **Aviso del motivo de bloqueo.** Mientras Ver, Email y PDF están desactivados, sobre la barra de acciones se muestra el motivo (los mismos textos que el tooltip, con la prioridad de RN-28) con un icono de información. Desaparece al poder exportar. |
| **RN-30** | **Carga al abrir un presupuesto del listado.** Al pulsar una fila, el número de esa fila muestra un spinner y queda atenuada, y ninguna fila admite más clics hasta que se abre la vista previa o falla (toast). Evita pedir el PDF dos veces.          |

---

## 8. Ejemplos numéricos verificados

Todos se han comprobado con las funciones de dominio y en el navegador. Reproducen las capturas de diseño.

Productos usados:

| Producto                 | Tarifa | Mín  | ERP % |
| ------------------------ | ------ | ---- | ----- |
| Aceite VE Premium 5L     | 45     | 36   | 10    |
| Aceite VE 1L             | 12     | 9,60 | 0     |
| Jamón Ibérico de Bellota | 180    | 150  | 0     |
| Chorizo Ibérico          | 25     | 20   | 5     |

### 8.1 Líneas

| Caso                         | Cálculo         | Subtotal | ¿Error?                     |
| ---------------------------- | --------------- | -------- | --------------------------- |
| Aceite 5L, valores iniciales | 45 × 1 × 0,90   | 40,50 €  | No                          |
| Chorizo, valores iniciales   | 25 × 1 × 0,95   | 23,75 €  | No                          |
| Aceite 1L, cantidad 3        | 12 × 3          | 36,00 €  | No                          |
| Aceite 1L, Dto € 2           | 12 − 2          | 10,00 €  | No                          |
| Aceite 1L, Dto € 50          | max(0, 12 − 50) | 0,00 €   | Sí (neto 0 < 9,60)          |
| Aceite 5L, ERP 26 %          | 45 × 0,74       | 33,30 €  | **Sí** (33,30 < 36)         |
| Aceite 1L a 9,59 €           | 9,59            | 9,59 €   | **Sí** (959 < 960 céntimos) |
| Aceite 1L a 9,60 €           | 9,60            | 9,60 €   | No (960 = 960)              |

Con las 4 líneas en sus valores iniciales: subtotal 256,25 €, base 256,25 €, IVA 53,81 €, total 310,06 €.

### 8.2 Descuento general del 8 % (captura 9)

Líneas: Aceite 5L con ERP 11 % (40,05 €), Aceite 1L a 9,60 € (9,60 €), Jamón (180 €) y Chorizo (23,75 €). Subtotal de líneas: **253,40 €**.

- Descuento general = 253,40 × 8 % = **20,272 €**, que se muestra como −20,27 €.
- Base = 233,128 → **233,13 €**. IVA = 48,957 → **48,96 €**. Total = 282,085 → **282,08 €**.
- Reparto y neto unitario:

| Línea     | Subtotal | Parte del dto. general        | Neto unitario | Mín  | ¿Error? |
| --------- | -------- | ----------------------------- | ------------- | ---- | ------- |
| Aceite 5L | 40,05    | 20,272 × 40,05/253,40 = 3,204 | 36,846        | 36   | No      |
| Aceite 1L | 9,60     | 0,768                         | 8,832         | 9,60 | **Sí**  |
| Jamón     | 180,00   | 14,400                        | 165,600       | 150  | No      |
| Chorizo   | 23,75    | 1,900                         | 21,850        | 20   | No      |

Resultado: 1 línea en error y el mensaje «El descuento general está provocando precios bajo mínimo en 1 línea(s).».

### 8.3 Descuento general de 1,05 € y de 100 € (capturas 10 y 12)

- **1,05 € sobre 253,40 €:** a la línea de 9,60 € le toca 1,05 × 9,60/253,40 = 0,0398 €. Su neto es 9,56 €, menor que 9,60 → **error en 1 línea**.
- **100 € sobre 343,80 €** (Aceite 1L a 100 €):
  - Base **243,80 €**, IVA **51,20 €**, total **295,00 €**.
  - Netos: Aceite 5L 28,40 (< 36), Aceite 1L 70,91 (≥ 9,60), Jamón 127,64 (< 150), Chorizo 16,84 (< 20).
  - Resultado: **3 líneas en error**.

> Nota de redondeo (RN-21): en el caso del 8 %, base 233,13 + IVA 48,96 = 282,09, pero el total que se muestra es 282,08, porque se calcula sin redondear (282,085 → 282,08). Así aparece en el diseño.

### 8.4 Todo el catálogo con 100 € (reparto proporcional)

| Líneas                | Subtotal | 100 € equivale a…    | Líneas en error               |
| --------------------- | -------- | -------------------- | ----------------------------- |
| 4 (promociones)       | 256,25 € | 39,0 % de cada línea | 4 (todas)                     |
| 10                    | 386,75 € | 25,9 %               | 10 (todas)                    |
| 21 (todo el catálogo) | 574,75 € | 17,4 %               | 3: Aceite 5L, Jamón y Chorizo |

Con todo el catálogo solo fallan las líneas cuyo margen sobre el mínimo es menor que el 17,4 %: Aceite 5L (11,1 %), Chorizo (15,8 %) y Jamón (16,7 %). El resto tiene un 20 % de margen. **Es el comportamiento esperado** (RN-15).

---

## 9. Errores y estados de la UI

| Situación                                                     | Comportamiento                                                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Cargando catálogo o clientes                                  | Spinner al final de la lista o del desplegable                                                                |
| Catálogo sin resultados                                       | «No hay productos que coincidan con la búsqueda»                                                              |
| Presupuesto sin líneas                                        | «Añade productos desde el catálogo para empezar»; no se muestran el descuento general ni el resumen           |
| Fallo de `/budgets/catalog`, `/product-families` o `/clients` | Toast de error con el `errorCode` traducido. Lo ya cargado se conserva                                        |
| Respuesta obsoleta (filtro cambiado mientras cargaba)         | Se descarta                                                                                                   |
| Error de negocio (RN-16)                                      | Ver RN-18                                                                                                     |
| Fallo de `GET /users`                                         | Toast de error con el `errorCode` traducido; el select queda vacío y el comercial preseleccionado se mantiene |
| Listado sin resultados                                        | «No hay presupuestos que coincidan con la búsqueda»                                                           |
| Cargando la vista previa de un presupuesto                    | La tabla del listado pasa a estado de carga y se ignoran más clics                                            |
| Falla `GET /budgets/:id` o la generación del PDF              | Toast de error (`budget.notFound` → «El presupuesto no existe»); el modal no se abre                          |

---

## 10. Responsabilidades frontend vs backend

**Hoy (specs 05 a 09):**

| Responsabilidad                                                         | Frontend | Backend |
| ----------------------------------------------------------------------- | :------: | :-----: |
| Servir clientes paginados con búsqueda por `name`                       |          |   ✅    |
| Servir catálogo paginado, filtrado y **ordenado** (promociones primero) |          |   ✅    |
| Servir categorías                                                       |          |   ✅    |
| Paginar, filtrar y ordenar el listado de presupuestos (spec 08)         |          |   ✅    |
| Servir el detalle del presupuesto                                       |          |   ✅    |
| Numerar los presupuestos (`PRE-AAAA-NNNN`)                              |          |   ✅    |
| Datos de precios coherentes (`min ≤ mode ≤ max ≤ rate`)                 |          |   ✅    |
| Evitar productos duplicados en el presupuesto                           |    ✅    |         |
| Validar los rangos de entrada (RN-10)                                   |    ✅    |         |
| Calcular subtotales, descuentos, base, IVA y total                      |    ✅    |         |
| Detectar líneas bajo mínimo                                             |    ✅    |         |

**Cuando exista el guardado, envío o PDF (spec futura), el backend deberá:**

1. **Recalcular el presupuesto en servidor** con las fórmulas RN-13 a RN-15 y RN-20, sin fiarse de los totales que mande el cliente. Bastará con que el frontend envíe la cabecera, las líneas (`productId`, `quantity`, `price`, `erpDiscountPercent`, `discountPercent`, `discountAmount`) y el descuento general.
2. **Revalidar RN-10 y RN-16** con los precios **vigentes** en ese momento, y rechazar el presupuesto con un `errorCode` por cada regla incumplida. Propuesta de nombre: `budget.belowMinimumPrice`, con los `productId` afectados. **No** debe validar el stock (RN-17 retirada).
3. Decidir cómo se representa el cliente «Pendiente de alta», que en el frontend es `id: 'pending'`. Por ejemplo, `clientId: null` más el usuario comercial como titular.
4. Persistir `date` y `validUntil` (fecha + 7 días), el contacto «A la atención de» y el `commercialId` elegido.

---

## 11. Mock vs. realidad

| Aspecto        | Mock (hoy)                                                                                           | Real                                      |
| -------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Activación     | `NUXT_PUBLIC_USE_BUDGET_MOCKS=true` (por defecto)                                                    | `false`                                   |
| Catálogo       | `app/modules/budgets/infra/mock/budgetCatalogMock.ts`: 21 productos, 600 ms de latencia              | `GET /budgets/catalog`                    |
| Categorías     | **Siempre reales** (con mocks, filtrar por familia real devuelve lista vacía)                        | `GET /prospecting-maps/product-families`  |
| Listado        | `app/modules/budgets/infra/mock/budgetsMock.ts`: 25 presupuestos, 600 ms de latencia                 | `GET /budgets` y `GET /budgets/:id`       |
| Clientes       | **Siempre reales**                                                                                   | `GET /prospecting-maps/clients`           |
| Comerciales    | **Siempre reales**                                                                                   | `GET /users?role=commercial`              |
| Filtro y orden | El mock filtra sin distinguir mayúsculas (sí distingue acentos) y ordena por promoción y descripción | Igual, ideal que tampoco distinga acentos |
| Retirada       | Hay `// TODO` en el mock, en `budgetCatalogRepository.ts` y en `nuxt.config.ts`                      | Borrar el mock y la flag                  |

---

## 12. Preguntas abiertas para backend

| #   | Pregunta                                                                                                                                                                                                                    | Situación actual en el frontend            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| P1  | **¿El IVA es siempre del 21 %?** Muchos productos de alimentación llevan un IVA reducido (10 % o 4 %). Si varía por producto, el catálogo debería traer un `vatRate` por producto y el resumen desglosaría el IVA por tipo. | Fijo al 21 % (`BUDGET_VAT_RATE`)           |
| P2  | **Política de redondeo fiscal:** ¿se redondea por línea, por base o solo el total? Hoy la base y el IVA mostrados pueden no sumar el total por 1 céntimo (sección 8.3).                                                     | Sin redondear; se redondea solo al mostrar |
| P3  | **Retirada: el stock ya no se valida.** (SPEC 09)                                                                                                                                                                           | Se ignora                                  |
| P4  | **Precios en tiempo real:** el diseño dice «Precios ERP (tiempo real)». ¿Hace falta refrescar los precios durante la edición, o basta con revalidar al guardar?                                                             | Los precios se fijan al añadir la línea    |
| P5  | **Búsqueda sin acentos:** ¿puede `description` ignorar los acentos (por ejemplo, «jamon» encuentra «Jamón»)?                                                                                                                | El mock no ignora acentos                  |
| P6  | **Precisión de precios:** ¿siempre 2 decimales, o el ERP puede dar más (precios por kg)?                                                                                                                                    | Se compara en céntimos                     |
| P7  | **Cliente pendiente de alta:** ¿cómo se guarda y quién lo da de alta después?                                                                                                                                               | Opción local, sin alta                     |
| P8  | **¿El máximo es un límite?** Hoy solo es una referencia y se puede vender por encima.                                                                                                                                       | Sin validación de máximo                   |
| P9  | **¿Quién y cuándo asigna el número de presupuesto?**                                                                                                                                                                        | El mock lo simula                          |
| P10 | **¿Qué hace pasar un presupuesto a Caducado?**                                                                                                                                                                              | Solo se muestra; la UI no lo cambia        |

---

## 13. Anexos

### A. Semilla del mock (productos en promoción)

| Producto                                | Formato / empaquetado | Tarifa | Máx   | Mín  | Moda  | ERP % |
| --------------------------------------- | --------------------- | ------ | ----- | ---- | ----- | ----- |
| Aceite de Oliva Virgen Extra Premium 5L | garrafa 5L            | 45     | 41,40 | 36   | 38,25 | 10    |
| Aceite de Oliva Virgen Extra 1L         | botella 1L            | 12     | 11,04 | 9,60 | 10,32 | 0     |
| Jamón Ibérico de Bellota                | pieza aprox. 7kg      | 180    | 171   | 150  | 162   | 0     |
| Chorizo Ibérico                         | pieza aprox. 800g     | 25     | 23,75 | 20   | 22,50 | 5     |

El resto de los 21 productos y las 8 categorías (Aceites, Embutidos, Quesos, Conservas, Vinos, Dulces, Frutos Secos y Condimentos) están en `budgetCatalogMock.ts`. Casi todos tienen el mínimo en el 80 % de la tarifa.

### B. Ficheros fuente y specs

| Ámbito                 | Ruta                                                                                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Specs                  | `specs/05-generar-presupuesto-cabecera-y-catalogo.md`, `specs/06-lineas-presupuesto-descuentos-y-resumen.md`, `specs/08-listado-presupuestos.md`, `specs/09-formulario-presupuesto-comercial-y-sin-stock.md`, `specs/15-pulido-ux-critique.md` |
| Contrato de endpoints  | `docs/budgets-endpoints.md`                                                                                                                                                                                                                    |
| DTOs y queries         | `app/modules/budgets/infra/dto/`, `app/modules/budgets/infra/queries/`                                                                                                                                                                         |
| Rutas de la API        | `app/modules/budgets/infra/budgetsApiPaths.ts`                                                                                                                                                                                                 |
| Repositorio            | `app/modules/budgets/infra/budgetCatalogRepository.ts`                                                                                                                                                                                         |
| Reglas de cálculo      | `app/modules/budgets/domain/budgetCalculations.ts`, `app/modules/budgets/domain/BudgetLine.ts`                                                                                                                                                 |
| Estado del presupuesto | `app/modules/budgets/ui/composables/useBudgetLines.ts`                                                                                                                                                                                         |
| Textos (i18n)          | `app/modules/budgets/ui/budgets.es.ts`                                                                                                                                                                                                         |
| Página                 | `app/pages/(dashboard)/budgets/new.vue`, `app/pages/(dashboard)/budgets/index.vue`                                                                                                                                                             |
| Comercial (spec 09)    | `domain/BudgetCommercialOption.ts`, `ui/composables/useBudgetCommercialSelect.ts`, `ui/components/BudgetCommercialSelect.vue`                                                                                                                  |
| Listado (spec 08)      | `domain/Budget.ts`, `infra/budgetsRepository.ts`, `infra/mock/budgetsMock.ts`, `ui/components/BudgetsTable.vue`, `ui/composables/useBudgets.ts`, `ui/composables/useBudgetPreview.ts`                                                          |
