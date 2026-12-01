# Documento funcional: Presupuestos (budgets)

Este documento es la referencia para el equipo de backend y para su agente. Describe el **comportamiento de negocio** de las vistas de presupuestos: el listado (`/budgets`) y «Generar Presupuesto» (`/budgets/new`):

- Los endpoints que consume y sus interfaces.
- El modelo de datos.
- **Todas las reglas de negocio** acordadas en las specs 05, 06, 07, 08, 09 y 16, con ejemplos numéricos verificados.
- El listado de presupuestos y su vista previa en PDF (spec 08).
- El campo Comercial y la retirada del stock (spec 09).
- La integración con el backend real, el cálculo en céntimos con IVA por línea y el guardado (spec 16).

> Este documento se puede leer sin los demás. El contrato técnico detallado de los endpoints (ejemplos `curl`, tipos y errores) está además en [`docs/budgets-endpoints.md`](./budgets-endpoints.md). Si los dos discrepan en payloads o query params, **manda el contrato**. Si este documento y la guía de backend (`budgets-frontend-api.md`) discrepan, manda la guía: describe lo que el servidor hace.

> **Estado actual:** el frontend usa el **backend real** para todo: catálogo, categorías, listado, detalle y guardado (`POST /budgets`). El formulario calcula los importes en el navegador con el mismo algoritmo que el servidor (céntimos enteros, IVA por línea) para mostrar el resumen y marcar las líneas bajo mínimo, pero **el servidor recalcula y revalida al guardar**. Al guardar, el presupuesto recibe su número `PRE-AAAA-NNNN`, el formulario queda bloqueado en solo lectura y la vista previa, el email y el PDF salen de lo guardado (ver la [sección 10](#10-responsabilidades-frontend-vs-backend)).

**Resumen en una frase:** un comercial elige un cliente y un comercial responsable, añade productos del catálogo como líneas editables (cantidad, precio y descuentos), aplica un descuento general y obtiene la base, el IVA por tipo y el total. El sistema marca como error, y bloquea la exportación de, cualquier línea cuyo precio neto unitario quede por debajo del precio mínimo de la línea: el precio especial del cliente, el precio de la promoción aplicada o, si no hay, el mínimo de catálogo (RN-16). Al guardar, el servidor numera el presupuesto.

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
11. [Mocks retirados](#11-mocks-retirados)
12. [Preguntas abiertas para backend](#12-preguntas-abiertas-para-backend)
13. [Anexos](#13-anexos)

---

## 1. Propósito y cómo leer este documento

- **Audiencia:** equipo de backend, producto y QA.
- **Qué es:**
  - Los contratos que el frontend consume.
  - Las fórmulas exactas de cálculo, que replican las del servidor.
  - Las validaciones que bloquean el presupuesto.
  - Las decisiones cerradas.
- **Qué no es:** no cubre editar, duplicar ni eliminar un presupuesto guardado, ni el envío real por email. Quedan para specs futuras.
- **Base:**
  - `specs/05-generar-presupuesto-cabecera-y-catalogo.md`: página, cabecera y catálogo.
  - `specs/06-lineas-presupuesto-descuentos-y-resumen.md`: líneas, descuentos, validaciones y resumen.
  - `specs/08-listado-presupuestos.md`: listado y vista previa.
  - `specs/09-formulario-presupuesto-comercial-y-sin-stock.md`: campo Comercial y retirada del stock.
  - `specs/15-pulido-ux-critique.md`: cabecera en una línea, nombres en dos líneas y estado vacío guiado.
  - `specs/16-presupuestos-contrato-backend-real.md`: backend real, IVA por línea, estados `active`/`expired` y guardado.
  - `specs/17-ajustes-ux-tablas-filtros-dashboard.md`: pie de tabla, «Limpiar filtros», botón de limpiar del catálogo y aviso de bloqueo sobre los botones.
  - La implementación de `app/modules/budgets/`, contrastada con las specs.
- **Convención de identificadores:** las reglas llevan el formato **RN-XX** para poder citarlas en tickets y en código. Las reglas retiradas no se renumeran.

---

## 2. Glosario de dominio

| Término                          | Definición                                                                                                                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Presupuesto**                  | Oferta económica que un comercial prepara para un cliente. Tiene una cabecera (cliente, fechas, contacto), líneas, un descuento general y un resumen. Se guarda con `POST /budgets` y desde entonces es de solo lectura. |
| **Nº presupuesto** (`number`)    | Identificador legible del presupuesto, con formato `PRE-AAAA-NNNN` (por ejemplo `PRE-2026-0001`). Lo asigna el servidor al guardar (RN-31).                                                                              |
| **Estado** (`status`)            | `active` («En vigor») o `expired` («Caducado»). No se guarda: lo calcula el servidor a partir de `validUntil`.                                                                                                           |
| **Comercial**                    | Usuario con rol `commercial` responsable del presupuesto (`commercial.fullName`). Se elige en la cabecera (RN-27).                                                                                                       |
| **Catálogo**                     | Productos que se pueden presupuestar, con sus precios del ERP. Se sirve desde `GET /budgets/catalog`.                                                                                                                    |
| **Categoría**                    | Familia de producto con productos presupuestables. Se sirve desde `GET /budgets/catalog/categories`.                                                                                                                     |
| **Línea**                        | Un producto del catálogo dentro del presupuesto, con cantidad, precio y descuentos propios. **Un producto aparece como máximo una vez** (RN-08).                                                                         |
| **Tarifa** (`prices.rate`)       | Precio de lista del ERP. Es el precio inicial de cada línea.                                                                                                                                                             |
| **Máximo** (`prices.max`)        | Precio máximo de referencia del ERP, etiquetado «Ref. alta». Se puede aplicar a la línea desde el popover. Puede ser mayor que la tarifa y el sistema **no** valida que el precio quede por debajo de él (P8).                 |
| **Mínimo** (`prices.min`)        | Precio mínimo de catálogo. Es el suelo de la línea salvo con precio especial o promoción aplicada, que fijan el suyo (RN-16). Es la regla de negocio principal. |
| **Moda** (`prices.mode`)         | Precio que los clientes aceptan más a menudo («Más aceptado»). Se puede aplicar a la línea desde el popover.                                                                                                             |
| **Stock** (`stock`)              | Unidades disponibles. El backend lo envía (siempre 0), pero el frontend lo ignora (SPEC 09).                                                                                                                             |
| **Formato** (`format`)           | Unidad de venta del ERP: «Unidad», «Kg» o «Caja».                                                                                                                                                                        |
| **Modo de venta** (`saleMode`)   | K (kilos), C (cajas) o U (unidades). Determina qué se teclea y cómo se calcula el importe (RN-34).                                                                                                                       |
| **Cantidad facturable**          | Kilos en modo K y unidades en C y U; es lo que multiplica el precio de la línea (RN-35).                                                                                                                                 |
| **Cajas / Unidades / Kilos**     | Columnas calculadas con la ficha del producto: cajas a 2 decimales; unidades y kilos a 3 (RN-34).                                                                                                                        |
| **Promoción** (`isPromotion`, `promotions`) | `isPromotion` indica que el producto tiene una promoción vigente para el cliente y condiciona el orden del catálogo (RN-06). `promotions` trae las promociones con sus tramos; si el cliente tiene una predeterminada (`defaultPromotionId`) se aplica siempre, y si no, el comercial elige una (RN-37). |
| **Precio especial** (`specialPrice`) | Precio pactado con el cliente para el producto, o un descuento en € o % sobre la tarifa (`price: null`). Manda su `finalPrice`. Gana siempre: sin promociones, y es también el mínimo de la línea (RN-37). La insignia «Precio especial» muestra en un tooltip de dónde sale («Tarifa 9,95 € − 0,55 € = 9,40 €»). |
| **Novedad** (`isNew`) | Marca de novedad del ERP. El catálogo la pinta como insignia «Novedad». |
| **IVA del producto** (`vatRate`) | Tipo de IVA del producto en %: 4, 5, 10 o 21, y hay productos al 0 %. Se copia a la línea y el IVA se calcula **por línea** (RN-20).                                                                                     |

| **Dto %** de línea               | Descuento porcentual adicional que pone el comercial en la línea (0–100).                                                                                                                                                |
| **Dto €** de línea               | Descuento en euros sobre el **total de la línea**, no por unidad.                                                                                                                                                        |
| **Subtotal de línea**            | Importe de la línea después de sus tres descuentos, antes del descuento general: precio × cantidad facturable (RN-13).                                                                                                   |
| **Descuento general**            | Descuento sobre todo el presupuesto, con una parte en % y otra en €, que se suman (RN-14).                                                                                                                               |
| **Base de línea**                | Subtotal de la línea menos su parte del descuento general (RN-15). Sobre ella se calcula el IVA de la línea.                                                                                                             |
| **Neto unitario**                | Base de la línea dividida entre la cantidad facturable (kg en K, unidades en C y U), redondeada a céntimos (RN-15). Es el valor que se compara con el mínimo.                                                            |
| **Base imponible / IVA / Total** | Subtotal de líneas menos el descuento general; suma del IVA de cada línea; base más IVA (RN-20).                                                                                                                         |
| **Desglose de IVA**              | Tabla del resumen con una fila por tipo de IVA (`vatRate`, base, cuota y total), de menor a mayor tipo (RN-20).                                                                                                          |
| **Tag de precio** | Origen del precio de la línea: «T» tarifa, «P» promoción, «E» precio especial y «Libre» cualquier otro precio tecleado o aplicado desde los botones Ref. alta, Mín y Moda (RN-12). |
| **Presupuesto guardado**         | Presupuesto devuelto por `POST /budgets`, con su número. El formulario queda bloqueado en solo lectura y Ver, Email y PDF usan sus importes (RN-31, RN-32).                                                              |

---

## 3. Actores, rutas y roles

| Actor         | Qué hace                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Comercial** | Prepara y guarda presupuestos en `/budgets/new`.                                                                 |
| **Admin**     | Mismo acceso que el comercial.                                                                                   |
| **Backend**   | Sirve clientes, comerciales, catálogo, categorías, listado y detalle. Guarda el presupuesto, lo numera y valida. |

| Ruta / operación                  | Sesión | Roles                 | Protección en frontend            | Protección en backend        |
| --------------------------------- | ------ | --------------------- | --------------------------------- | ---------------------------- |
| `/budgets`                        | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role` | —                            |
| `/budgets/new`                    | Sí     | `admin`, `commercial` | Middleware `auth.global` + `role` | —                            |
| `GET /budgets`                    | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403` |
| `GET /budgets/:id`                | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403` |
| `POST /budgets`                   | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403` |
| `GET /budgets/catalog`            | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403` |
| `GET /budgets/catalog/categories` | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Bearer + rol → `401` / `403` |
| `GET /prospecting-maps/clients`   | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Ya existe                    |
| `GET /users?role=commercial`      | Sí     | `admin`, `commercial` | `$api` inyecta el Bearer          | Ya existe                    |

Todos los roles con acceso ven todos los presupuestos: el listado no se filtra por usuario.

Sin sesión, la UI redirige a `/login`. Con un rol no permitido, redirige a `/`.

---

## 4. Flujo de la pantalla

### Listado de presupuestos (`/budgets`)

1. La entrada «Presupuestos» del menú abre `/budgets`. La cabecera tiene el botón **«Nuevo presupuesto»**, que lleva a `/budgets/new`.
2. La tabla muestra Nº presupuesto, Cliente, Fecha, Fecha validez, Comercial y Estado, con 10 filas por página y orden por fecha descendente.
3. El buscador filtra por número de presupuesto o nombre de cliente, y el select filtra por estado (`active` / `expired`). Cualquier cambio vuelve a la página 1.
4. Al pulsar una fila, la tabla muestra carga, se pide `GET /budgets/:id`, se genera el PDF y se abre la vista previa. Desde ella se puede descargar el PDF.

### Formulario (`/budgets/new`)

```
┌──────────────────────────── Cabecera ────────────────────────────┐
│ Cliente* ▾  Comercial* ▾  Fecha  Válido hasta  Atención (1 línea)│
└──────────────────────────────────────────────────────────────────┘
┌── Catálogo  ⊘ ───┐ ┌── Líneas del presupuesto ────────────────────┐
│ Buscar producto  │ │ PRODUCTO (Ref.) │ M │ CANT │ CAJAS │ UD │ KILOS │
│ [Categoría ▾]    │ │ PRECIO (T|P|E|Libre) 👁 │ IVA% │ DTO % │
│ ★ promociones    │ │ DTO € │ SUBTOTAL │ 🗑  (selector de promoción)       │
│   productos    + │ │ Descuento general %   Descuento general €    │
│   (scroll ∞)     │ │       Subtotal / Dto / Base / IVA por tipo   │
└──────────────────┘ │                 TOTAL                        │
                     │ [Banner de errores bloqueantes]              │
                     │            ⚠ Aviso de bloqueo (a la derecha) │
                     │ [Guardar] [Ver] [Email] [PDF]                │
                     └──────────────────────────────────────────────┘
```

1. **Cabecera.**
   - El comercial elige un cliente. **El cliente es obligatorio y empieza vacío** (RN-01 retirada).
   - Elige el **comercial** responsable. Si el usuario logueado es comercial viene preseleccionado; si es admin, vacío.
   - Puede cambiar la fecha; «Válido hasta» se recalcula solo y se muestra como texto de solo lectura (no es editable).
   - Opcionalmente indica un contacto.
   - Los cinco campos van en una sola línea a partir de 1360 px de ancho; por debajo se reparten en dos columnas.
2. **Catálogo.** Busca por nombre y filtra por categoría («Todas las categorías» y cada categoría de `GET /budgets/catalog/categories`; no hay opción «Sin categoría»). El catálogo no tiene ojo de precios: los precios se consultan desde el ojo de cada línea. El `+` añade el producto como línea. Los nombres largos se parten en dos líneas en lugar de truncarse. Debajo del nombre, cada producto muestra su referencia en un badge y, tras una barra, su unidad de venta (`format`). A la derecha del título hay un botón de solo icono (⊘) que limpia la búsqueda y la categoría; está desactivado cuando no hay ningún filtro aplicado.
3. **Líneas.** Sin líneas, el panel indica cómo empezar y recuerda que el precio mínimo limita el descuento. Edita la cantidad, el precio, el Dto % y el Dto €. Con promociones disponibles aparece bajo el precio un selector de promoción con el nombre de cada una (o la promoción fija con su nombre truncado y un tooltip, o «Precio especial»). La referencia va bajo el nombre del producto, en gris; la tabla no tiene columna de referencia ni de empaquetado. La columna de unidades se titula «UD» y la de precio va centrada.
   - El ojo de la línea aplica Tarifa, Ref. alta, Mín o Moda con un clic.
   - La papelera elimina la línea.
4. **Descuento general.** Introduce un % o un importe en €, o ambos.
5. **Resumen.** Muestra el subtotal de líneas, el descuento general (si es mayor que 0), la base imponible, **una fila de IVA por cada tipo** presente en las líneas y el total. En la barra de acciones el resumen compacto «IVA» muestra la cuota total.
6. **Validación continua.** En cada cambio se recalculan los errores: solo el precio bajo mínimo. Si hay errores:
   - las filas afectadas se pintan en rojo;
   - el total se pinta en rojo;
   - aparece un banner: «No se puede descargar ni enviar el presupuesto hasta corregirlas».
7. **Guardar.** El botón «Guardar» de la barra de acciones envía `POST /budgets` (RN-31). Está bloqueado por los mismos motivos que la exportación: sin líneas, con errores, sin cliente o sin comercial. Mientras Ver, Email y PDF no tengan presupuesto guardado, quedan desactivados con el aviso «Guarda el presupuesto para poder verlo, enviarlo o descargarlo».
8. **Precarga desde el recomendador.** `/budgets/new?from=recommender` añade como líneas, a tarifa, los productos que dejó el recomendador (`useBudgetPreload`, `sessionStorage` con la clave `nv:budget-preload:v1`). Se consume una sola vez, quita el parámetro de la URL y muestra el toast «n productos añadidos desde el recomendador». El cliente y el comercial se eligen en la cabecera como siempre. Detalle en [`recommender-flujo-funcional.md`](./recommender-flujo-funcional.md).
9. **Tras guardar** el formulario queda en solo lectura, muestra el número del presupuesto y ofrece «Nuevo presupuesto», que vacía la cabecera y las líneas y lo desbloquea (RN-32). Ver, Email y PDF se activan y usan la respuesta del servidor.

---

## 5. Endpoints

Base URL: `NUXT_PUBLIC_API_BASE` (prefijo `/api/v1`). JSON en `camelCase`. Importes como `number` en euros, con hasta 2 decimales. Requieren `Authorization: Bearer <accessToken>`.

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

### 5.2 `GET /budgets/catalog`

Productos del catálogo con sus precios, paginados. El frontend los pide con scroll infinito, **20 por página**.

| Param         | Tipo     | Obligatorio | Descripción                                                                                            |
| ------------- | -------- | ----------- | ------------------------------------------------------------------------------------------------------ |
| `page`        | `number` | No (1)      | Página, base 1                                                                                         |
| `limit`       | `number` | No (20)     | Tamaño de página. Máximo 500: con un valor mayor responde `400` (el recomendador pide 500)             |
| `description` | `string` | No          | Coincidencia parcial sobre `description`, sin distinguir mayúsculas (y sin acentos si es posible)      |
| `categoryId`  | `string` | No          | UUID de una categoría. Se combina con `description` (AND). Cualquier valor que no sea un UUID da `400` |

El frontend **no envía** los parámetros vacíos. La opción «Todas las categorías» equivale a no enviar `categoryId`.

**Orden obligatorio (RN-06):** primero `isPromotion: true` (promoción vigente para el cliente); dentro de cada grupo, `description` en orden ascendente. **Lo aplica el backend.** El frontend no reordena, porque rompería la coherencia entre páginas.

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
      "prices": { "rate": 45, "max": 41.4, "min": 36, "mode": 38.25 },
      "specialPrice": null,
      "defaultPromotionId": null,
      "promotions": [
        {
          "id": "dbe39eb9-d734-4e12-ab99-6e244340c8db",
          "code": "8825",
          "description": "PROMOCIONES VENTAS POR CAJA",
          "validFrom": "2026-11-07",
          "validTo": "2030-01-01",
          "tiers": [
            { "measure": "boxes", "from": 1, "to": null, "discountAmount": 1, "discountPercent": 0, "price": 44 }
          ]
        }
      ]
    }
  ]
}
```

| Campo             | Tipo                    | Descripción                                                                                         |
| ----------------- | ----------------------- | --------------------------------------------------------------------------------------------------- |
| `id`              | `string`                | Identificador estable del producto. Es la clave de la línea: un producto, una línea                 |
| `reference`       | `string`                | Referencia interna o del ERP                                                                        |
| `description`     | `string`                | Nombre visible                                                                                      |
| `format`          | `string \| null`        | Cantidad de venta, visible en el catálogo. `null` se muestra vacío                                  |
| `packaging`       | `string \| null`        | **Siempre `null`.** El frontend lo ignora y ya no muestra empaquetado                               |
| `categoryId`      | `string \| null`        | UUID de la categoría (sección 5.3); `null` si el producto no tiene                                  |
| `isNew`           | `boolean`               | Marca de novedad del ERP (insignia «Novedad»)                                                       |
| `isPromotion`     | `boolean`               | Tiene una promoción vigente para el cliente; condiciona el orden. `false` con precio especial       |
| `stock`           | `number`                | Siempre 0. Se recibe, pero el frontend lo ignora (SPEC 09)                                          |
| `vatRate`         | `number`                | % de IVA del producto (4, 5, 10, 21; hay productos al 0 %). Se copia a la línea (RN-20)             |
| `specialPrice`    | `{ price, discountPercent, discountAmount, finalPrice } \| null` | Solo con `clientId`: precio especial vigente del cliente. `price` es el precio pactado o `null` si es un descuento sobre `prices.rate`; `finalPrice` ya trae los descuentos. Sin promociones |
| `defaultPromotionId` | `string \| null`     | Solo con `clientId`: promoción que el cliente tiene siempre                                         |
| `promotions`      | `Promotion[]`           | Promociones vigentes hoy con sus tramos (`measure`, `from`, `to`, `price`); vacío con precio especial |
| `priceUnit`       | `'kg' \| 'unit'`        | Unidad de los precios: €/Kg en K y €/Ud en C y U                                                    |
| `saleModes`       | `('K' \| 'C' \| 'U')[]` | Modos en los que se puede vender; el primero es el de por defecto                                   |
| `defaultSaleMode` | `'K' \| 'C' \| 'U'`     | Modo con el que se añade la línea                                                                   |
| `unitsPerBox`     | `number \| null`        | Unidades por caja de la ficha; `null` si no se conoce (no se ofrece C)                              |
| `kgPerUnit`       | `number \| null`        | Kilos por unidad de la ficha; `null` en algunos productos C y U                                     |
| `prices.rate`     | `number`                | Tarifa; es el precio inicial de la línea                                                            |
| `prices.max`      | `number`                | Precio máximo de referencia. Puede ser mayor que la tarifa; no se valida                            |
| `prices.min`      | `number`                | Precio mínimo de catálogo; con precio especial o promoción aplicada el suelo es el suyo (RN-16)     |
| `prices.mode`     | `number`                | Precio moda («más aceptado»)                                                                        |

**Coherencia esperada de los datos.** El frontend no la valida:

- Todos los precios ≥ 0.
- `clientId` (opcional, UUID): solo se envía con un cliente del listado; sin él el catálogo trae las promociones genéricas. Un cliente inexistente responde `422 BUDGET_CLIENT_NOT_FOUND`.
- `min ≤ mode`. El máximo puede quedar por encima de la tarifa.

#### Modos de venta (RN-34)

Cada línea se vende en un modo. La cantidad que teclea el comercial es siempre un entero y su significado depende del modo:

| Modo         | Se teclea     | Cajas                 | Unids                 | Kilos                | Multiplica      |
| ------------ | ------------- | --------------------- | --------------------- | -------------------- | --------------- |
| K (kilos)    | piezas        | 0                     | piezas                | piezas × `kgPerUnit` | kilos (€/kg)    |
| C (cajas)    | cajas enteras | cajas                 | cajas × `unitsPerBox` | unids × `kgPerUnit`  | unidades (€/ud) |
| U (unidades) | unidades      | unids ÷ `unitsPerBox` | cantidad              | unids × `kgPerUnit`  | unidades (€/ud) |

- Formato K → solo K; formato C → C (por defecto) o U; formato U → U (por defecto) o C.
- Sin `unitsPerBox` no hay modo C. No se admiten medias cajas.
- En modo K el campo cantidad se etiqueta «Piezas» y muestra los kilos calculados al lado.
- Los kilos de la ficha no se pueden editar; los calcula el sistema.
- Los productos K sin `kgPerUnit` no salen del catálogo.

### 5.3 `GET /budgets/catalog/categories`

Categorías del filtro del catálogo: solo las familias con productos presupuestables. Array directo, sin paginar, ordenado por nombre. Se piden una vez por sesión.

```json
[
  { "id": "9b2a6c1e-4d3f-4a8b-9e7d-1f2c3b4a5d6e", "name": "Carnes" },
  { "id": "3de16714-2f14-48df-b4c7-859744f7a16b", "name": "SOSA" }
]
```

El frontend añade «Todas las categorías» (sin `categoryId`). No existe «Sin categoría»: `categoryId=none` responde `400`.

### 5.4 `GET /budgets`

Listado paginado de presupuestos, **10 por página**, ordenado por `date` descendente (y `number` descendente si empatan).

| Param    | Tipo                    | Obligatorio | Descripción                                                                                               |
| -------- | ----------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `page`   | `number`                | No (1)      | Página, base 1                                                                                            |
| `limit`  | `number`                | No (10)     | Elementos por página                                                                                      |
| `search` | `string`                | No          | Coincidencia parcial, sin distinguir mayúsculas, sobre `number` y `clientName`. No se envía si está vacío |
| `status` | `'active' \| 'expired'` | No          | No se envía con «Todos los estados»                                                                       |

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

`clientName` es `string | null`. Si llegara `null`, el listado muestra el texto de respaldo «Pendiente de alta» (`list.pendingClient`).

### 5.5 `GET /budgets/:id`

Detalle del presupuesto: la cabecera del listado más las líneas, el descuento general y los **importes guardados** por el servidor. Se pide al abrir la vista previa. Las líneas son una instantánea: no traen `prices` ni `stock`.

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

La vista previa y el PDF usan estos importes **sin recalcular** (RN-25). Con un id desconocido responde `404` con `errorCode: "BUDGET_NOT_FOUND"` («El presupuesto no existe»).

Las líneas traen `reference`, `saleMode`, `quantity`, `unitsPerBox`, `boxes`, `units`, `kilos` y `priceUnit` para pintar las columnas del formulario y del PDF. El detalle **no** trae código, NIF ni dirección del cliente: solo `clientName`. El PDF generado al guardar usa el snapshot del cliente seleccionado en el formulario; los PDFs abiertos desde el listado solo pueden mostrar el nombre hasta que el backend añada el cliente al detalle.

### 5.6 `POST /budgets`

Guarda el presupuesto. El servidor le asigna el número `PRE-AAAA-NNNN`, calcula `validUntil` (fecha + 7 días) y el estado, y **recalcula todos los importes**. El frontend **no envía importes**, solo los datos del comercial.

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

- `attention` se recorta; si queda vacío, el servidor guarda `null`.
- `lines[].saleMode` es obligatorio y debe estar en los `saleModes` del producto.
- `lines[].quantity` es un entero de 1 a 100.000: piezas (K), cajas (C) o unidades (U).
- **Cliente libre:** el frontend mantiene `clientName` en lugar de `clientId`, pero el backend actual lo rechaza con `400 BUDGET_INVALID` (`errors.clientId`). Queda pendiente de soporte del backend.
- Todo número va como número JSON con 2 decimales como máximo.

**Respuesta de éxito:** el `BudgetDetailDto` completo de la sección 5.5, con el `number` asignado.

**Errores** (contrato común de la sección 5.7):

| Status | `errorCode`                    | Cuándo                                                                                |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------- |
| `400`  | `BUDGET_INVALID`               | El payload incumple el contrato (rangos, formato, líneas vacías…)                     |
| `422`  | `BUDGET_CLIENT_NOT_FOUND`      | El cliente ya no existe                                                               |
| `422`  | `BUDGET_COMMERCIAL_NOT_FOUND`  | El comercial ya no existe                                                             |
| `422`  | `BUDGET_PRODUCT_NOT_QUOTABLE`  | Algún producto ya no se puede presupuestar. `context.productIds` lista cuáles         |
| `422`  | `BUDGET_SALE_MODE_NOT_ALLOWED` | Alguna línea usa un modo que el producto no admite. `context.productIds` lista cuáles |
| `422`  | `BUDGET_BELOW_MINIMUM_PRICE`   | Alguna línea queda bajo el mínimo vigente. `context.productIds` lista cuáles          |

### 5.7 Contrato común de errores

Es el mismo de todo el proyecto (`app/modules/shared/infra/Error.ts`):

```ts
type Error = {
  statusCode: number
  timestamp: string
  path: string
  method: string
  message: string
  errorCode: string // la UI lo traduce con i18n y lo muestra en un toast
  context?: { productIds?: string[] } // en los 422 de líneas
}
```

Si falla un `GET`, la UI muestra un toast con el `errorCode` traducido y conserva lo que ya hubiera cargado. En la primera carga, la lista queda vacía.

---

## 6. Interfaces TypeScript

### 6.1 Contrato con el backend (DTOs, commands y queries)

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

type BudgetCatalogPricesDto = { rate: number; max: number; min: number; mode: number }

type BudgetSaleModeDto = 'K' | 'C' | 'U'
type BudgetPriceUnitDto = 'kg' | 'unit'

type BudgetCatalogProductDto = {
  id: string
  reference: string
  description: string
  format: string | null
  packaging: string | null // siempre null; el frontend lo ignora
  categoryId: string | null
  isNew: boolean
  isPromotion: boolean // promoción vigente para el cliente
  stock: number // siempre 0; el frontend lo ignora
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

**Listado, detalle y guardado**, en `infra/dto/BudgetsDto.ts`, `infra/queries/BudgetsQuery.ts` e `infra/command/CreateBudgetCommand.ts`:

```ts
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
  referencePrice: number | null // null en presupuestos anteriores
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

type BudgetsQuery = {
  page?: number
  limit?: number
  search?: string
  status?: BudgetStatusDto
}

type CreateBudgetCommand = {
  // El backend actual solo acepta clientId; clientName da 400 BUDGET_INVALID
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
    promotionId: string | null // elegida por el comercial; null con predeterminada, precio especial o sin promoción
  }[]
  generalDiscount: { percent: number; amount: number }
}
```

### 6.2 Modelo de dominio del presupuesto (frontend)

Ficheros en `app/modules/budgets/domain/`.

```ts
// Cliente del presupuesto: siempre uno real, obligatorio
type BudgetClientOption = { id: string; label: string; client: Client }

// Comercial responsable del presupuesto
type BudgetCommercialOption = { id: string; label: string } // label = fullName

// 'notSaved' va el último: solo bloquea Ver, Email y PDF, nunca el botón Guardar
type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient' | 'noCommercial' | 'notSaved'

// Cabecera: tipo ilustrativo. En el código son refs sueltas de useBudgetHeader()
type BudgetHeader = {
  client: BudgetClientOption | null // obligatorio; empieza en null
  commercial: BudgetCommercialOption | null // obligatorio; ver RN-27
  date: string // 'YYYY-MM-DD', hoy por defecto
  validUntil: string // 'YYYY-MM-DD', date + 7 días (calculado, no editable)
  attention: string // «A la atención de», opcional
}

type BudgetPriceSource = 'rate' | 'free' // tag «T» | «Libre»

type BudgetLine = {
  productId: string
  reference: string
  description: string
  prices: { rate: number; max: number; min: number; mode: number }
  vatRate: number // % de IVA del producto
  saleMode: BudgetSaleMode // inicial defaultSaleMode
  saleModes: BudgetSaleMode[] // modos admitidos por el producto
  priceUnit: BudgetPriceUnit // kg en K, unit en C y U
  unitsPerBox: number | null
  kgPerUnit: number | null
  quantity: number // entero 1–100.000; inicial 1
  price: number // >= 0; inicial: la referencia (resolveLineReference)
  priceSource: BudgetPriceSource // 'rate' | 'promotion' | 'special' | 'free'
  specialPrice: BudgetSpecialPrice | null // { price, discountPercent, discountAmount, finalPrice }
  defaultPromotionId: string | null
  promotions: BudgetPromotion[]
  promotionId: string | null // elegida por el comercial
  discountPercent: number // 0–100; inicial 0
  discountAmount: number // € sobre el total de la línea, >= 0; inicial 0
}

type BudgetGeneralDiscount = {
  percent: number // 0–100
  amount: number // € >= 0
}

type BudgetVatBreakdownRow = { vatRate: number; taxableBase: number; vat: number; total: number }

type BudgetSummary = {
  linesSubtotal: number
  generalDiscount: number // importe en € efectivamente aplicado
  taxableBase: number
  vat: number // suma del IVA de cada línea
  total: number
  vatBreakdown: BudgetVatBreakdownRow[] // de menor a mayor tipo
  belowMinimumIds: Set<string> // productId de líneas bajo mínimo
}
```

**Dominio del listado y del detalle**, en `domain/Budget.ts`:

```ts
type BudgetStatus = 'active' | 'expired'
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
type BudgetDetail = BudgetListItem & {
  attention: string | null
  lines: BudgetDetailLine[] // con vatRate, subtotal, generalDiscountShare, taxableBase y vat
  generalDiscount: BudgetGeneralDiscount
  summary: { linesSubtotal; generalDiscount; taxableBase; vat; total; vatBreakdown }
}
```

`BudgetDocument` (el documento que se exporta a PDF) lleva `number`, `commercialName`, las líneas con su subtotal guardado y el `summary` con `vatBreakdown`. Siempre se construye con `buildBudgetDocumentFromDetail`, a partir del detalle guardado: no hay una ruta de construcción desde el formulario.

Los importes se mantienen como `number` en euros en el dominio y la UI. Solo `budgetCalculations.ts` trabaja en céntimos y centésimas internamente.

Funciones puras, sin dependencias de Nuxt, en `domain/BudgetLine.ts` y `domain/budgetCalculations.ts`:

| Función                                  | Qué hace                                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `buildBudgetLine(product)`               | Crea la línea con los valores iniciales (RN-09), incluido su `vatRate`                                  |
| `resolvePriceSource(price, rate)`        | `'rate'` si el precio es igual a la tarifa en céntimos; si no, `'free'` (RN-12)                         |
| `calculateLineSubtotal(line)`            | Subtotal de la línea en euros (RN-13)                                                                   |
| `calculateBudgetSummary(lines, general)` | Resumen completo: descuento general, base, IVA por línea, desglose y líneas bajo mínimo (RN-14 a RN-21) |

---

## 7. Reglas de negocio

### 7.1 Cabecera

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-01** | **Retirada (SPEC 16).** Ya no existe el cliente «Pendiente de alta». El **cliente es obligatorio y el formulario empieza con el campo vacío**; sin cliente, Ver, Email, PDF y Guardar quedan bloqueados con el motivo `noClient`. El alta de clientes pendientes queda fuera de alcance (P7). No se renumera, igual que RN-17.                                                                                                                                                                       |
| **RN-02** | **Búsqueda de clientes** por `name`, con un debounce de 300 ms. Cada búsqueda vuelve a la página 1 y sustituye los resultados. El scroll pide páginas de 10.                                                                                                                                                                                                                                                                                                                                         |
| **RN-03** | **Fecha** por defecto hoy (hora local). Se puede editar.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **RN-04** | **Válido hasta** = fecha + **7 días naturales**. Se calcula siempre y no se puede editar. Cruza meses y años (28/12/2026 → 04/01/2027). El servidor lo vuelve a calcular al guardar.                                                                                                                                                                                                                                                                                                                 |
| **RN-05** | **A la atención de**: texto libre opcional. Al guardar se recorta; si queda vacío, el servidor guarda `null`.                                                                                                                                                                                                                                                                                                                                                                                        |
| **RN-27** | **Comercial obligatorio.** Se elige en la cabecera con un select con búsqueda (`name`, debounce de 300 ms) y scroll de 10 en 10 sobre `GET /users?role=commercial`. Viene preseleccionado con el usuario logueado si es comercial y vacío si es admin. No tiene X para vaciarlo: se cambia eligiendo otro.                                                                                                                                                                                           |
| **RN-28** | **Sin comercial no se exporta ni se guarda.** Ver, Email, PDF y Guardar quedan desactivados con el tooltip «Selecciona un comercial para poder exportar el presupuesto», y el mismo motivo se muestra siempre como aviso visible (fondo y borde de aviso, alineado a la derecha, justo encima de los botones) (el tooltip solo aparece con el ratón, no en táctil). Prioridad de motivos: sin líneas → con errores → sin cliente → sin comercial → sin guardar (`notSaved`, que no bloquea Guardar). |

### 7.2 Catálogo

| Id        | Regla                                                                                                                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-06** | **Orden:** primero las promociones y después el resto, cada grupo por `description` ascendente. Lo garantiza el backend en todas las páginas.                                                                                                                                               |
| **RN-07** | **Filtros:** `description`, parcial y sin distinguir mayúsculas, combinado (AND) con `categoryId` (UUID de `GET /budgets/catalog/categories`). Al cambiar un filtro el frontend espera 300 ms, vuelve a la página 1 y descarta las respuestas obsoletas. Páginas de 20 con scroll infinito. |
| **RN-08** | **Un producto solo puede estar una vez en el presupuesto.** Una vez añadido, el catálogo lo muestra atenuado y con check en lugar de `+`. Si se elimina la línea, vuelve a poder añadirse.                                                                                                  |

### 7.3 Líneas

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-09** | **Valores iniciales de una línea:** modo = `defaultSaleMode` del producto, cantidad 1, precio = el de referencia (precio especial, promoción o tarifa; RN-37) con su tag, Dto % = 0, Dto € = 0, `vatRate` = el del producto. La línea guarda también `reference`, `saleModes`, `priceUnit`, `unitsPerBox`, `kgPerUnit`, `specialPrice`, `defaultPromotionId` y `promotions` del producto. |
| **RN-10** | **Rangos válidos:** cantidad entera de 1 a 100.000; precio ≥ 0; Dto € ≥ 0; Dto % entre 0 y 100. Un valor fuera de rango, decimal en la cantidad o vacío **no se aplica**: el campo vuelve a su último valor válido al salir de él. El precio no se recorta al mínimo: se permite escribirlo y se marca como error (RN-16). Solo se ofrecen los modos de `saleModes`; sin `unitsPerBox` no hay C. Al cambiar de modo se conserva la cantidad y el precio vuelve a la referencia (RN-34). |
| **RN-11** | **Precios rápidos:** el ojo de la línea (el único que existe: el catálogo no tiene) ofrece Tarifa, Ref. alta, Mín y Moda («Más aceptado»). Al pulsar uno se aplica ese precio y el popover se cierra.                                                                                                                                                                                                                                                                                                                                                                     |
| **RN-12** | **Tag de precio:** «T», «P» o «E» si el precio es igual, en céntimos, al de referencia de la línea (tarifa, promoción o precio especial). En cualquier otro caso es «Libre», aunque el precio venga de Ref. alta, Mín o Moda. Si se vuelve a escribir el precio de referencia, el tag vuelve a su origen. El tag es informativo: no bloquea nada. |
| **RN-13** | **Subtotal de línea (algoritmo en céntimos).** El dinero se maneja en céntimos enteros y los porcentajes en centésimas de punto (21 % → 2100); la cantidad facturable va en milésimas (kilos en K, unidades en C y U). El Dto % se aplica antes del Dto €, con un único redondeo; el Dto € se resta después del **total de la línea**, no por unidad. El resultado nunca es negativo:<br>`subtotal = max(0, redondear(precio × cantidadFacturable × (1 − Dto%) − Dto€))`<br>El redondeo es a céntimos, mitad hacia arriba. |

### 7.4 Descuento general

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-14** | **El % y el € se suman** y el total nunca supera el subtotal de líneas:<br>`linesSubtotal = Σ subtotal de línea`<br>`generalDiscount = min(linesSubtotal, redondear(linesSubtotal × percent/100) + amount)`<br>Rangos: % entre 0 y 100; € ≥ 0. Igual que en las líneas, un valor inválido vuelve al último válido.                                                                                                                                                                                                                                                                                                                                                      |
| **RN-15** | **Reparto por mayor resto.** El descuento general se reparte entre las líneas en proporción a su subtotal, en céntimos enteros: cada línea recibe la parte entera de `generalDiscount × subtotal / linesSubtotal` y los céntimos que sobran van a las líneas con mayor resto (a igualdad, a la primera).<br>`baseDeLínea = subtotal − parte`<br>`netoUnitario = redondear(baseDeLínea / cantidadFacturable)`<br>**Consecuencia confirmada:** un mismo importe en € pesa menos cuanto mayor es el presupuesto. Por eso, al añadir líneas, algunas pueden dejar de estar en error (ver la sección 8.4). Con el % no pasa: el porcentaje que pesa en cada línea no cambia. |

### 7.5 Validaciones que bloquean

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-16** | **Mínimo de la línea.** Una línea está en error si `redondear(baseDeLínea / cantidadFacturable) < mínimoDeLínea`, comparado en céntimos enteros. El `mínimoDeLínea` es el precio especial si lo hay; el precio del tramo de la promoción aplicada (aunque quede por debajo de `prices.min`); o `prices.min`. La comparación es por kg en K y por unidad en C y U. Todos los descuentos (Dto %, Dto € y la parte del general) se miden contra ese suelo. El IVA no interviene. El Dto ERP % ya no existe. |
| **RN-17** | **Retirada (SPEC 09): la cantidad no se valida contra el stock.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **RN-18** | **Efecto de los errores en la UI:**<br>• **Fila en error:** fondo rojo y subtotal en rojo. Si es por mínimo, el input de precio va en rojo y se muestra «Precio por debajo del mínimo permitido».<br>• **Banner:** «N línea(s) por debajo del precio mínimo permitido», más «No se puede descargar ni enviar el presupuesto hasta corregirlas».<br>• **Descuento general:** si es mayor que 0 y hay líneas bajo el mínimo efectivo, sus inputs se marcan en rojo y aparece «El descuento general está provocando precios bajo mínimo en N línea(s).».<br>• **Total:** en rojo si hay cualquier error; si no, en el color primario.                                                                                                                             |
| **RN-19** | **Los errores no impiden editar**, pero bloquean Guardar, Ver, Email y PDF. **El servidor revalida RN-16 al guardar** con los precios vigentes (sección 10).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### 7.6 Resumen

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-20** | **IVA por línea y desglose.** El IVA se calcula **línea a línea** con el `vatRate` de cada producto, no sobre el total:<br>`ivaDeLínea = redondear(baseDeLínea × vatRate / 100)`<br>`taxableBase = linesSubtotal − generalDiscount`<br>`vat = Σ ivaDeLínea`<br>`total = taxableBase + vat`<br>El resumen incluye `vatBreakdown`: una fila por tipo de IVA presente, ordenada de menor a mayor, con `vatRate`, `taxableBase` (suma de las bases de las líneas de ese tipo), `vat` (suma de sus cuotas) y `total = taxableBase + vat`. El desglose se muestra en el resumen del formulario, en la vista previa y en el PDF. |
| **RN-21** | **Redondeo.** Todos los redondeos se hacen en céntimos, mitad hacia arriba, en los pasos descritos en RN-13 a RN-20. Los importes mostrados (formato es-ES y €, por ejemplo «1.234,50 €») son ya céntimos exactos, así que la suma mostrada **siempre cuadra**: base + IVA = total. Este algoritmo replica el del servidor al céntimo; si el formulario no coincidiera, marcaría líneas bajo mínimo distintas.                                                                                                                                                                                                            |
| **RN-22** | La fila «Dto. general» solo se muestra si el descuento general es mayor que 0, y en negativo (por ejemplo «−20,27 €»).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

### 7.7 Listado y guardado

| Id        | Regla                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **RN-23** | La búsqueda (debounce de 300 ms) filtra por número de presupuesto o cliente. El select filtra por estado. Cualquier cambio de filtro vuelve a la página 1. Se muestran 10 presupuestos por página.                                                                                                                                                                                                                                                                                                                                                                                                      |
| **RN-24** | El estado `active` («En vigor») se pinta en verde (`success`) y `expired` («Caducado») en gris (`neutral`), ambos `subtle`. El filtro envía `active` / `expired`. El estado lo calcula el servidor con `validUntil`.                                                                                                                                                                                                                                                                                                                                                                                    |
| **RN-25** | La vista previa y el PDF se construyen con el detalle (`GET /budgets/:id` o la respuesta de `POST /budgets`) y usan los importes que trae el servidor (`subtotal`, `generalDiscountShare`, `taxableBase`, `vat` y `summary`) **sin recalcular**. No se revalida el mínimo: el presupuesto ya está hecho.                                                                                                                                                                                                                                                                                                |
| **RN-26** | **PDF.** A4 horizontal. Cabecera de la página 1 con el logo, los sellos AENOR, «PRESUPUESTO DE VENTA», datos de empresa, número, fecha y validez; card de cliente a la derecha solo con los datos disponibles. Tabla de 11 columnas (`Ref.`, `Descripción`, `M`, `Cajas`, `Unids`, `Kg`, `Precio`, `IVA`, `DTO %`, `DTO €`, `Importe`), precio con 2 decimales y unidad. Bajo la descripción de una línea con promoción aplicada, «Promoción {nombre}». Pie en todas las páginas con «Página X de Y» y el texto de protección de datos. Páginas 2+ con línea compacta y encabezado de tabla repetido. Nombre de fichero: `presupuesto-pre-2026-0001-{cliente}-{fecha}.pdf`. |
| **RN-29** | **Aviso del motivo de bloqueo.** Mientras Guardar, Ver, Email y PDF están desactivados, sobre la barra de acciones se muestra el motivo (los mismos textos que el tooltip, con la prioridad de RN-28) con un icono de información. Desaparece al poder exportar.                                                                                                                                                                                                                                                                                                                                        |
| **RN-30** | **Carga al abrir un presupuesto del listado.** Al pulsar una fila, el número de esa fila muestra un spinner y queda atenuada, y ninguna fila admite más clics hasta que se abre la vista previa o falla (toast). Evita pedir el PDF dos veces.                                                                                                                                                                                                                                                                                                                                                          |
| **RN-31** | **Guardar y numerar.** El botón «Guardar» envía `POST /budgets` con cabecera, líneas y descuento general, **sin importes**. Solo se activa con líneas válidas, cliente y comercial. Mientras hay una petición en curso el botón queda desactivado y se ignoran más clics (evita duplicados). El servidor asigna el número `PRE-AAAA-NNNN` y devuelve el detalle completo, que pasa a ser la fuente de Ver, Email y PDF. Guardar muestra un toast con el número.                                                                                                                                         |
| **RN-32** | **Formulario bloqueado tras guardar.** Con el presupuesto guardado, cabecera, catálogo, líneas y descuento general quedan en solo lectura y se muestra el número. Ver, Email y PDF se activan. El botón «Nuevo presupuesto» vacía la cabecera y las líneas y desbloquea el formulario. Editar, duplicar o eliminar un presupuesto guardado queda fuera de alcance.                                                                                                                                                                                                                                      |
| **RN-33** | **Rechazo del servidor.** Los errores de `POST /budgets` se tratan por `errorCode` (sección 9). Con `BUDGET_PRODUCT_NOT_QUOTABLE`, `BUDGET_SALE_MODE_NOT_ALLOWED` o `BUDGET_BELOW_MINIMUM_PRICE`, además del toast, las líneas cuyo `productId` está en `context.productIds` se marcan en rojo con el aviso de la propia línea. La marca desaparece al editar o eliminar esa línea.                                                                                                                                                                                                                     |
| **RN-34** | **Modos de venta.** Cada línea se vende en K (kilos), C (cajas) o U (unidades); el selector solo aparece si `saleModes` tiene más de un modo. La cantidad tecleada es entera: piezas (K), cajas (C) o unidades (U). Cajas, unidades y kilos se calculan con `unitsPerBox` y `kgPerUnit` de la ficha y no se editan: cajas a 2 decimales; unidades y kilos a 3. En K la etiqueta es «Piezas» y se muestra «N piezas ≈ X,XXX kg». Al cambiar de modo se conserva la cantidad y el precio vuelve a la tarifa (tag «T»).                                                                                    |
| **RN-35** | **Cantidad facturable.** Es la cantidad que multiplica el precio: kilos en K y unidades en C y U. Se calcula en milésimas y el subtotal y el mínimo se comparan con ella (RN-13, RN-16). Si la cantidad facturable es 0, la línea queda en error y no se puede guardar.                                                                                                                                                                                                                                                                                                                                 |
| **RN-36** | **Catálogo por cliente.** `clientId` se envía solo con un cliente del listado (no con cliente libre ni sin cliente); sin él el catálogo trae las promociones genéricas. Al cambiar el cliente se recarga el catálogo. Si hay líneas, se pide confirmación y, al aceptar, se vacían las líneas y el descuento general; al cancelar se restaura el cliente anterior. |
| **RN-37** | **Precio de referencia de la línea.** Con precio especial: su `finalPrice` (también cuando `price` es `null` y el descuento se aplica sobre la tarifa), sin promociones. Si no, la promoción efectiva es `defaultPromotionId` (fija) o la que elija el comercial (o ninguna). Entre los tramos alcanzados se aplica el de menor `price`: `measure: boxes` cuenta cajas (unidades ÷ `unitsPerBox`, en cualquier modo) y `units` cuenta unidades (piezas en K). Sin tramo alcanzado, la tarifa. |
| **RN-38** | **Precio automático.** Mientras el origen no sea «Libre», el precio sigue a la referencia al cambiar la cantidad. Cambiar el modo o la promoción reinicia el precio a la referencia, también desde «Libre». Teclear un precio distinto de la referencia pasa la línea a «Libre»; la cantidad ya no lo toca. |
| **RN-39** | **Guardado con promociones.** El `POST` envía `promotionId` por línea (`null` con predeterminada, precio especial o sin promoción). Los 422 `BUDGET_PROMOTION_NOT_APPLICABLE` y `BUDGET_PROMOTION_NOT_DEFAULT` marcan en rojo las líneas de `context.productIds`. |
| **RN-36** | **Datos del cliente en el PDF.** El detalle solo trae `clientName`; el PDF generado al guardar usa el snapshot del cliente seleccionado (código, NIF, razón social, dirección, teléfono). El PDF abierto desde el listado muestra solo el nombre hasta que el backend añada el cliente al detalle. Nunca se inventan datos ni se buscan por nombre.                                                                                                                                                                                                                                                     |

---

## 8. Ejemplos numéricos verificados

> **Nota (SPEC 25):** los ejemplos de esta sección que incluyen un «Dto ERP %» (aceite 5L, chorizo, presupuesto 65/11.472) se calcularon antes de que el ERP lo retirara. Con el algoritmo actual ese porcentaje no existe; un descuento equivalente se introduce como Dto % del comercial y los importes no cambian. Para los casos con precio especial y promoción, ver la sección 5.4 de la guía del backend y la SPEC 25.

Todos se han calculado con la función real `calculateBudgetSummary` de `app/modules/budgets/domain/budgetCalculations.ts` (céntimos, IVA por línea, reparto por mayor resto).

### 8.1 IVA por línea y desglose

Salmón 3 × 30 € con IVA del 10 % y huevos 2 × 12 € con IVA del 4 %, sin descuentos:

| Línea  | Subtotal | IVA  | Cuota | Total |
| ------ | -------- | ---- | ----- | ----- |
| Salmón | 90,00 €  | 10 % | 9,00  | 99,00 |
| Huevos | 24,00 €  | 4 %  | 0,96  | 24,96 |

Base **114,00 €**, IVA **9,96 €**, total **123,96 €**. Desglose (de menor a mayor tipo):

| Tipo | Base    | IVA    | Total   |
| ---- | ------- | ------ | ------- |
| 4 %  | 24,00 € | 0,96 € | 24,96 € |
| 10 % | 90,00 € | 9,00 € | 99,00 € |

### 8.2 Líneas

Los cuatro productos de los ejemplos, todos al 21 % de IVA:

| Producto                 | Tarifa | Mín  | ERP % |
| ------------------------ | ------ | ---- | ----- |
| Aceite VE Premium 5L     | 45     | 36   | 10    |
| Aceite VE 1L             | 12     | 9,60 | 0     |
| Jamón Ibérico de Bellota | 180    | 150  | 0     |
| Chorizo Ibérico          | 25     | 20   | 5     |

| Caso                           | Cálculo          | Subtotal | ¿Error?                     |
| ------------------------------ | ---------------- | -------- | --------------------------- |
| Aceite 5L, valores iniciales   | 45 × 1 × 0,90    | 40,50 €  | No                          |
| Chorizo, valores iniciales     | 25 × 1 × 0,95    | 23,75 €  | No                          |
| Aceite 1L, cantidad 3          | 12 × 3           | 36,00 €  | No                          |
| Aceite 1L, Dto € 2             | 12 − 2           | 10,00 €  | No                          |
| Aceite 1L, Dto € 50            | max(0, 12 − 50)  | 0,00 €   | Sí (neto 0 < 9,60)          |
| Aceite 5L, ERP 26 %            | 45 × 0,74        | 33,30 €  | **Sí** (33,30 < 36)         |
| Aceite 5L, ERP 10 % y Dto 10 % | 45 × 0,90 × 0,90 | 36,45 €  | No (se aplican en cascada)  |
| Aceite 1L a 9,59 €             | 9,59             | 9,59 €   | **Sí** (959 < 960 céntimos) |
| Aceite 1L a 9,60 €             | 9,60             | 9,60 €   | No (960 = 960)              |

Con las 4 líneas en sus valores iniciales: subtotal 256,25 €, base 256,25 €, IVA por línea **53,82 €** (8,51 + 2,52 + 37,80 + 4,99) y total **310,07 €**. Con el IVA calculado por línea, el desglose tiene una sola fila: 21 % → 256,25 / 53,82 / 310,07.

### 8.3 Descuento general del 8 %

Líneas: Aceite 5L con ERP 11 % (40,05 €), Aceite 1L a 9,60 € (9,60 €), Jamón (180 €) y Chorizo (23,75 €). Subtotal de líneas: **253,40 €**.

- Descuento general = redondear(253,40 × 8 %) = **20,27 €** (2.027 céntimos).
- Base = **233,13 €**. IVA = **48,96 €**. Total = **282,09 €**. La suma cuadra: 233,13 + 48,96 = 282,09.
- Reparto por mayor resto (2.027 céntimos): partes enteras 320, 76, 1.439 y 189 (suman 2.024); los 3 céntimos restantes van a las líneas con mayor resto (Chorizo, Jamón y Aceite 1L):

| Línea     | Subtotal | Parte del dto. general | Base de línea | Neto unitario | Mín  | ¿Error? |
| --------- | -------- | ---------------------- | ------------- | ------------- | ---- | ------- |
| Aceite 5L | 40,05    | 3,20                   | 36,85         | 36,85         | 36   | No      |
| Aceite 1L | 9,60     | 0,77                   | 8,83          | 8,83          | 9,60 | **Sí**  |
| Jamón     | 180,00   | 14,40                  | 165,60        | 165,60        | 150  | No      |
| Chorizo   | 23,75    | 1,90                   | 21,85         | 21,85         | 20   | No      |

Resultado: 1 línea en error y el mensaje «El descuento general está provocando precios bajo mínimo en 1 línea(s).».

### 8.4 Descuento general de 1,05 € y de 100 €

- **1,05 € sobre 253,40 €** (mismas líneas que en 8.3): el reparto da 0,17, 0,04, 0,74 y 0,10 €. A la línea de 9,60 € le toca 0,04 €, así que su base y su neto son 9,56 €, menor que 9,60 → **error en 1 línea**. Base 252,35 €, IVA 52,99 €, total 305,34 €.
- **100 € sobre 343,80 €** (Aceite 5L con ERP 11 % y Aceite 1L a 100 €):
  - Base **243,80 €**, IVA **51,20 €**, total **295,00 €**.
  - Netos: Aceite 5L 28,40 (< 36), Aceite 1L 70,91 (≥ 9,60), Jamón 127,65 (< 150), Chorizo 16,84 (< 20).
  - Resultado: **3 líneas en error**.

### 8.5 Todo el catálogo con 100 € (reparto proporcional)

| Líneas                | Subtotal | 100 € equivale a…    | Líneas en error               |
| --------------------- | -------- | -------------------- | ----------------------------- |
| 4 (promociones)       | 256,25 € | 39,0 % de cada línea | 4 (todas)                     |
| 10                    | 386,75 € | 25,9 %               | 10 (todas)                    |
| 21 (todo el catálogo) | 574,75 € | 17,4 %               | 3: Aceite 5L, Jamón y Chorizo |

Con las 4 líneas: base 156,25 €, IVA 32,81 € y total 189,06 €. Con todo el catálogo solo fallan las líneas cuyo margen sobre el mínimo es menor que el 17,4 %: Aceite 5L (11,1 %), Chorizo (15,8 %) y Jamón (16,7 %). El resto tiene un 20 % de margen. **Es el comportamiento esperado** (RN-15). Las filas de 10 y 21 líneas proceden del catálogo de las specs 05 y 06 (datos de diseño); la validación del mínimo no depende del IVA.

### 8.6 Modos de venta (presupuesto 65/11.472 del ERP)

| Producto                              | M   | Cantidad | Cajas | Unids | Kilos | Precio     | Importe                 |
| ------------------------------------- | --- | -------- | ----- | ----- | ----- | ---------- | ----------------------- |
| 6473 Centro pulido jamón (4 kg/ud)    | K   | 1        | 0,00  | 1     | 4,000 | 41,25 €/kg | 4 × 41,25 = **165,00**  |
| 7189 (0,125 kg/ud)                    | K   | 20       | 0,00  | 20    | 2,500 | 11,80 €/kg | 2,5 × 11,80 = **29,50** |
| 5658 Piquillo (6 ud/caja, 1 kg/ud)    | C   | 1        | 1,00  | 6     | 6,000 | 4,47 €/ud  | 6 × 4,47 = **26,82**    |
| 12017 Gyoza (100 ud/caja, 0,02 kg/ud) | U   | 20       | 0,20  | 20    | 0,400 | 0,42 €/ud  | 20 × 0,42 = **8,40**    |

El presupuesto de ejemplo del ERP (41 líneas: 12 K, 21 C y 8 U) da una base de **1.671,81 €**. El PDF del ERP suma **144,03 €** de IVA porque agrupa por tipo; nuestro backend, que redondea por línea, da **144,04 €** y un total de **1.815,85 €**. Es la diferencia esperada de un céntimo.

---

## 9. Errores y estados de la UI

| Situación                                                               | Comportamiento                                                                                                       |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Cargando catálogo o clientes                                            | Spinner al final de la lista o del desplegable                                                                       |
| Catálogo sin resultados                                                 | «No hay productos que coincidan con la búsqueda»                                                                     |
| Presupuesto sin líneas                                                  | «Añade productos desde el catálogo para empezar»; no se muestran el descuento general ni el resumen                  |
| Fallo de `/budgets/catalog`, `/budgets/catalog/categories` o `/clients` | Toast de error con el `errorCode` traducido. Lo ya cargado se conserva                                               |
| Respuesta obsoleta (filtro cambiado mientras cargaba)                   | Se descarta                                                                                                          |
| Línea bajo mínimo en el formulario (RN-16)                              | Ver RN-18                                                                                                            |
| Fallo de `GET /users`                                                   | Toast de error con el `errorCode` traducido; el select queda vacío y el comercial preseleccionado se mantiene        |
| Listado sin resultados                                                  | «No hay presupuestos que coincidan con la búsqueda»                                                                  |
| Cargando la vista previa de un presupuesto                              | La tabla del listado pasa a estado de carga y se ignoran más clics                                                   |
| Falla `GET /budgets/:id` o la generación del PDF                        | Toast de error (`BUDGET_NOT_FOUND` → «El presupuesto no existe»); el modal no se abre                                |
| Guardado correcto                                                       | Toast con el número, formulario en solo lectura y Ver, Email y PDF activos (RN-31, RN-32)                            |
| `400` `BUDGET_INVALID`                                                  | Toast: «Los datos del presupuesto no son válidos. Revísalos e inténtalo de nuevo». El formulario sigue editable      |
| `422` `BUDGET_CLIENT_NOT_FOUND`                                         | Toast: «El cliente seleccionado ya no existe. Elige otro cliente»                                                    |
| `422` `BUDGET_COMMERCIAL_NOT_FOUND`                                     | Toast: «El comercial seleccionado ya no existe. Elige otro comercial»                                                |
| `422` `BUDGET_PRODUCT_NOT_QUOTABLE`                                     | Toast y líneas de `context.productIds` en rojo (RN-33). Hay que eliminarlas para poder guardar                       |
| `422` `BUDGET_SALE_MODE_NOT_ALLOWED`                                    | Toast y líneas de `context.productIds` en rojo (RN-33). Hay que cambiar el modo o quitar el producto                 |
| `422` `BUDGET_BELOW_MINIMUM_PRICE`                                      | Toast y líneas de `context.productIds` en rojo (RN-33). Hay que corregir sus precios o descuentos para poder guardar |

La clave i18n de cada error es el propio `errorCode`. En un rechazo, el formulario no se bloquea.

---

## 10. Responsabilidades frontend vs backend

| Responsabilidad                                                          | Frontend | Backend |
| ------------------------------------------------------------------------ | :------: | :-----: |
| Servir clientes paginados con búsqueda por `name`                        |          |   ✅    |
| Servir catálogo paginado, filtrado y **ordenado** (promociones primero)  |          |   ✅    |
| Servir categorías con productos presupuestables                          |          |   ✅    |
| Paginar, filtrar y ordenar el listado de presupuestos (spec 08)          |          |   ✅    |
| Servir el detalle con los importes guardados                             |          |   ✅    |
| Numerar los presupuestos (`PRE-AAAA-NNNN`) al guardar                    |          |   ✅    |
| Calcular `validUntil` y el estado `active` / `expired`                   |          |   ✅    |
| **Recalcular los importes al guardar** (RN-13 a RN-20)                   |          |   ✅    |
| **Revalidar el precio mínimo al guardar** con los precios vigentes       |          |   ✅    |
| Validar cliente, comercial y productos presupuestables al guardar        |          |   ✅    |
| Evitar productos duplicados en el presupuesto                            |    ✅    |         |
| Validar los rangos de entrada (RN-10)                                    |    ✅    |         |
| Calcular cajas, unidades y kilos y la cantidad facturable (RN-34, RN-35) |    ✅    |         |
| Enviar `saleMode` por línea y validarlo contra los `saleModes`           |    ✅    |   ✅    |
| Calcular subtotales, descuentos, IVA por línea y total para mostrarlos   |    ✅    |         |
| Detectar líneas bajo mínimo para avisar antes de guardar                 |    ✅    |         |
| Enviar solo los datos del comercial, sin importes                        |    ✅    |         |

Al guardar, el servidor **no se fía de ningún total del cliente**: recalcula con el algoritmo en céntimos, revalida el mínimo con los precios vigentes y responde con los importes definitivos. El cálculo del frontend es una réplica para mostrar el resumen y avisar antes; si los precios del ERP cambian entre que se añade la línea y se guarda, el `422 BUDGET_BELOW_MINIMUM_PRICE` manda (RN-33). El servidor **no** valida el stock (RN-17 retirada) ni el precio máximo (P8).

---

## 11. Mocks retirados

Desde la SPEC 16 los presupuestos **no usan mocks**. El catálogo, las categorías, el listado, el detalle y el guardado llaman siempre a la API real; ya no existen la carpeta `infra/mock/` del módulo ni el flag de configuración que los activaba. Los clientes y los comerciales ya usaban los endpoints reales.

| Aspecto     | Origen                            |
| ----------- | --------------------------------- |
| Catálogo    | `GET /budgets/catalog`            |
| Categorías  | `GET /budgets/catalog/categories` |
| Listado     | `GET /budgets`                    |
| Detalle     | `GET /budgets/:id`                |
| Guardado    | `POST /budgets`                   |
| Clientes    | `GET /prospecting-maps/clients`   |
| Comerciales | `GET /users?role=commercial`      |

El desarrollo local depende de que el backend esté disponible.

---

## 12. Preguntas abiertas para backend

Respondidas con la SPEC 16 y la guía de backend, salvo donde se indica.

| #   | Pregunta                                                                                                            | Respuesta                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P1  | **¿El IVA es siempre del 21 %?**                                                                                    | **No.** Cada producto trae su `vatRate` (4, 5, 10, 21; hay productos al 0 %), el IVA se calcula por línea y el resumen lo desglosa por tipo (RN-20).         |
| P2  | **Política de redondeo fiscal.**                                                                                    | Redondeo a céntimos, mitad hacia arriba, **por línea**: el IVA se redondea en cada línea y la base y el IVA mostrados suman exactamente el total (RN-21).    |
| P3  | **Retirada: el stock ya no se valida.** (SPEC 09)                                                                   | Se ignora. El backend envía `stock` siempre a 0.                                                                                                             |
| P4  | **Precios en tiempo real:** ¿hace falta refrescar los precios durante la edición, o basta con revalidar al guardar? | Basta con revalidar al guardar: los precios se fijan al añadir la línea y el servidor responde `422 BUDGET_BELOW_MINIMUM_PRICE` si el mínimo cambió (RN-33). |
| P5  | **Búsqueda sin acentos.**                                                                                           | Sigue pendiente como mejora del servidor; el frontend envía el texto tal cual.                                                                               |
| P6  | **Precisión de precios:** ¿siempre 2 decimales?                                                                     | Se envían y comparan en céntimos, con 2 decimales como máximo.                                                                                               |
| P7  | **Cliente pendiente de alta.**                                                                                      | No existe. El cliente es obligatorio (RN-01 retirada); backend lo añadirá más adelante.                                                                      |
| P8  | **¿El máximo es un límite?**                                                                                        | No. Es una referencia, puede ser mayor que la tarifa y no se valida. La etiqueta «Máx» se mantiene.                                                          |
| P9  | **¿Quién y cuándo asigna el número de presupuesto?**                                                                | El servidor, al guardar con `POST /budgets` (RN-31).                                                                                                         |
| P10 | **¿Qué hace pasar un presupuesto a Caducado?**                                                                      | El servidor calcula `status` con `validUntil` (fecha + 7 días); no se guarda. La UI solo lo muestra.                                                         |

---

## 13. Anexos

### A. Ejemplos de productos

| Producto                                | Formato    | Tarifa | Máx   | Mín  | Moda  | ERP % |
| --------------------------------------- | ---------- | ------ | ----- | ---- | ----- | ----- |
| Aceite de Oliva Virgen Extra Premium 5L | garrafa 5L | 45     | 41,40 | 36   | 38,25 | 10    |
| Aceite de Oliva Virgen Extra 1L         | botella 1L | 12     | 11,04 | 9,60 | 10,32 | 0     |
| Jamón Ibérico de Bellota                | pieza      | 180    | 171   | 150  | 162   | 0     |
| Chorizo Ibérico                         | pieza      | 25     | 23,75 | 20   | 22,50 | 5     |

Son los valores de los diseños, usados en los ejemplos de la sección 8. El catálogo real lo sirve el backend.

### B. Ficheros fuente y specs

| Ámbito                  | Ruta                                                                                                                                                                                                                                                                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Specs                   | `specs/05-generar-presupuesto-cabecera-y-catalogo.md`, `specs/06-lineas-presupuesto-descuentos-y-resumen.md`, `specs/08-listado-presupuestos.md`, `specs/09-formulario-presupuesto-comercial-y-sin-stock.md`, `specs/15-pulido-ux-critique.md`, `specs/16-presupuestos-contrato-backend-real.md`, `specs/17-ajustes-ux-tablas-filtros-dashboard.md` |
| Contrato de endpoints   | `docs/budgets-endpoints.md`                                                                                                                                                                                                                                                                                                                         |
| DTOs, commands, queries | `app/modules/budgets/infra/dto/`, `app/modules/budgets/infra/command/`, `app/modules/budgets/infra/queries/`                                                                                                                                                                                                                                        |
| Rutas de la API         | `app/modules/budgets/infra/budgetsApiPaths.ts`                                                                                                                                                                                                                                                                                                      |
| Repositorios            | `app/modules/budgets/infra/budgetCatalogRepository.ts`, `app/modules/budgets/infra/budgetsRepository.ts`                                                                                                                                                                                                                                            |
| Reglas de cálculo       | `app/modules/budgets/domain/budgetCalculations.ts`, `app/modules/budgets/domain/BudgetLine.ts`                                                                                                                                                                                                                                                      |
| Estado del presupuesto  | `app/modules/budgets/ui/composables/useBudgetLines.ts`, `app/modules/budgets/ui/composables/useBudgetSave.ts`                                                                                                                                                                                                                                       |
| Textos (i18n)           | `app/modules/budgets/ui/budgets.es.ts`                                                                                                                                                                                                                                                                                                              |
| Página                  | `app/pages/(dashboard)/budgets/new.vue`, `app/pages/(dashboard)/budgets/index.vue`                                                                                                                                                                                                                                                                  |
| Comercial (spec 09)     | `domain/BudgetCommercialOption.ts`, `ui/composables/useBudgetCommercialSelect.ts`, `ui/components/BudgetCommercialSelect.vue`                                                                                                                                                                                                                       |
| Listado (spec 08)       | `domain/Budget.ts`, `infra/budgetsRepository.ts`, `ui/components/BudgetsTable.vue`, `ui/composables/useBudgets.ts`, `ui/composables/useBudgetPreview.ts`                                                                                                                                                                                            |
