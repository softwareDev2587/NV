# SPEC 05 — Generar presupuesto: página, cabecera y catálogo

> **Status:** Aprobada
> **Depends on:** —
> **Date:** 2026-11-04
> **Objective:** Añadir la vista `/budgets/new` («Generar Presupuesto») con cabecera de cliente y fechas, y un catálogo de productos con buscador, categorías, scroll infinito y popover de precios, sirviendo catálogo y categorías desde mocks activables por variable de entorno.

## Why this spec exists

Los comerciales necesitan montar presupuestos para clientes desde la aplicación. Los diseños están en `references/1..12-*.png`. La feature completa es grande, así que se divide en dos specs:

- Esta (SPEC 05) cubre el módulo DDD `budgets`, la página, la cabecera, el catálogo y los mocks.
- SPEC 06 cubre las líneas del presupuesto, las reglas de precio, los descuentos y el resumen.

El backend aún no expone un catálogo con precios. `GET /prospecting-maps/products` no trae tarifa, máximo, mínimo, moda, categoría ni promoción. Por eso se define un contrato nuevo (`GET /budgets/catalog`), que se sirve con mocks mientras el backend no exista. El select de clientes usa el endpoint real ya existente.

## Scope

**In:**

- Entrada «Generar Presupuesto» en el menú lateral, después de Productos, para los roles admin y comercial.
- Página `/budgets/new` (layout `dashboard`, middleware `role`) con el título «Generar Presupuesto».
- Cabecera en una card con 4 campos en fila:
  - **Cliente \*** (select): con búsqueda por `name` y scroll infinito contra `GET /prospecting-maps/clients?page&limit&name`. Su primera opción es fija y está seleccionada por defecto: «Pendiente de alta (a mi nombre)», que muestra el tag «Pendiente de alta» con una X junto al label.
  - **Fecha**: input de fecha, hoy por defecto.
  - **Válido hasta (7 días)**: deshabilitado, igual a fecha + 7 días.
  - **A la atención de**: texto opcional con el placeholder «Contacto (opcional)».
- Cuerpo en dos columnas:
  - Columna izquierda, card «Catálogo»:
    - Buscador «Buscar producto...», que filtra por `description`.
    - Select de categorías, con la opción «Todas las categorías».
    - Listado con scroll infinito y los productos en promoción primero.
  - Item del catálogo:
    - Nombre en una línea con elipsis y cantidad de venta debajo (`format`).
    - Ojo que abre un popover con Tarifa, Máximo, Mínimo (en rojo), Precio moda (en verde) y Stock (en un tag).
    - Botón `+` que emite `add`.
    - Prop `added`: el item sale atenuado y con check en lugar de `+`. Se conecta en SPEC 06.
  - Columna derecha: card «Líneas del presupuesto» con el estado vacío «Añade productos desde el catálogo para empezar».
- Módulo `app/modules/budgets/` con las capas domain, infra y ui:
  - Contrato `GET /budgets/catalog` y `GET /budgets/catalog/categories`.
  - Mock de ambos y repositorio.
- Variable `NUXT_PUBLIC_USE_BUDGET_MOCKS` (`runtimeConfig.public.useBudgetMocks`, `true` por defecto). Solo afecta a catálogo y categorías. Los `// TODO` de retirada van en el mock, en el repositorio y en `nuxt.config.ts`.
- `@vueuse/core` como dependencia directa, para `useInfiniteScroll`.
- Utilidad `formatCurrency` en `app/modules/shared/utils/currency.ts`.
- Documento de contrato `docs/budgets-endpoints.md` para backend.
- Responsive (columnas apiladas en móvil) y modo claro/oscuro.
- Verificación de interfaz con el MCP de Playwright.

**Out of scope (for future specs):**

- Líneas del presupuesto, reglas de precio, descuentos y resumen (SPEC 06).
- Barra inferior con Ver, WhatsApp, Email, PDF y resumen compacto.
- Guardar o persistir el presupuesto.
- Refresco de precios ERP en tiempo real (toast «Precios actualizados desde ERP»).
- Alta del cliente «Pendiente de alta».
- Tests automatizados.

## Data model

### Contrato `GET /budgets/catalog`

```ts
// infra/queries/BudgetCatalogQuery.ts
type BudgetCatalogQuery = {
  page?: number
  limit?: number // 20 en la UI
  description?: string // coincidencia parcial, case-insensitive
  categoryId?: string
}

// infra/dto/BudgetCatalogDto.ts
type BudgetCatalogPricesDto = {
  rate: number // precio de tarifa
  max: number
  min: number // nunca se puede vender por debajo
  mode: number // precio moda («más aceptado»)
}

type BudgetCatalogProductDto = {
  id: string
  reference: string
  description: string
  format: string | null // cantidad de venta: '1Kg', 'tarro 350g'
  packaging: string | null // empaquetado de línea: 'pieza aprox. 7kg', 'garrafa 5L'
  categoryId: string
  isPromotion: boolean
  stock: number
  erpDiscount: number // % de descuento ERP por defecto
  prices: BudgetCatalogPricesDto
}

type BudgetCatalogDto = {
  pagination: { total: number; page: number; limit: number }
  items: BudgetCatalogProductDto[] // promociones primero, después por description
}
```

### Contrato `GET /budgets/catalog/categories`

```ts
// infra/dto/BudgetCategoryDto.ts
type BudgetCategoryDto = { id: string; name: string }
// respuesta: BudgetCategoryDto[]
```

### Dominio

- `domain/BudgetCatalogProduct.ts`:
  - `BudgetCatalogProduct` tiene la misma forma que el DTO, con `prices: BudgetCatalogPrices`.
  - `buildBudgetCatalogProduct` normaliza `format` y `packaging` (`null` → `''`).
- `domain/BudgetCatalog.ts`: `{ products: BudgetCatalogProduct[]; pagination }` + `buildBudgetCatalog`.
- `domain/BudgetCategory.ts`: `BudgetCategory` + `buildBudgetCategory`.

### Estado de UI de la cabecera

```ts
// ui/composables/useBudgetHeader.ts
type BudgetClientOption =
  | { type: 'pending' } // «Pendiente de alta (a mi nombre)»
  | { type: 'client'; client: Client } // Client de app/modules/clients/domain

const client: Ref<BudgetClientOption | null> // por defecto { type: 'pending' }
const date: Ref<string> // 'YYYY-MM-DD', hoy
const validUntil: ComputedRef<string> // date + 7 días
const attention: Ref<string>
```

### Semilla del mock

Se reproducen los valores de las capturas. Por ejemplo:

| Producto                                | Formato / empaquetado | Tarifa | Máx   | Mín  | Moda  | Stock | ERP % | Promo |
| --------------------------------------- | --------------------- | ------ | ----- | ---- | ----- | ----- | ----- | ----- |
| Aceite de Oliva Virgen Extra Premium 5L | garrafa 5L            | 45     | 41.40 | 36   | 38.25 | 250   | 10    | sí    |
| Aceite de Oliva Virgen Extra 1L         | botella 1L            | 12     | 11.04 | 9.60 | 10.32 | 580   | 0     | sí    |
| Jamón Ibérico de Bellota                | pieza aprox. 7kg      | 180    | 171   | 150  | 162   | 45    | 0     | sí    |
| Chorizo Ibérico                         | pieza aprox. 800g     | 25     | 23.75 | 20   | 22.50 | 320   | 5     | sí    |

La semilla incluye además unos 16 productos más hasta llegar a ~20. Entre ellos están Lomo Embuchado, Queso Manchego Curado, Queso de Cabra Semicurado, Conserva de Pimientos del Piquillo y Mermelada de Naranja Amarga (tarro 350g).

Las categorías son 8: Aceites, Embutidos, Quesos, Conservas, Vinos, Dulces, Frutos Secos y Condimentos.

El mock:

- filtra por `description` (trim, case-insensitive) y `categoryId`;
- ordena con las promociones primero;
- pagina;
- espera 600 ms, como en `claims/infra/mock/incidentMock.ts`.

## Implementation plan

1. Dependencias y configuración:
   - `pnpm add @vueuse/core`.
   - `runtimeConfig.public.useBudgetMocks: true` en `nuxt.config.ts`, con `// TODO`.
   - `NUXT_PUBLIC_USE_BUDGET_MOCKS=true` en `.env.example`.
   - `formatCurrency` en `app/modules/shared/utils/currency.ts`.
2. Infra:
   - `budgetsApiPaths.ts`.
   - DTOs y query del catálogo y de las categorías.
   - `mock/budgetCatalogMock.ts` (semilla, filtros, orden, paginación y `// TODO`).
   - `budgetCatalogRepository.ts` (`getCatalog`, `getCategories`; mock o `$api` según la flag, con `// TODO`).
   - Barrel `index.ts`.
3. Dominio: `BudgetCatalogProduct.ts`, `BudgetCatalog.ts`, `BudgetCategory.ts` y el barrel. El repositorio devuelve siempre dominio.
4. i18n y menú:
   - `ui/budgets.es.ts`, registrado en `i18n/locales/es.ts`.
   - `sideBar.budget` en `shared.es.ts`.
   - Entrada en `DashboardSideBar.vue` (admin y comercial, `to: '/budgets/new'`, icono `i-lucide-message-square`).
   - Página `app/pages/(dashboard)/budgets/new.vue` como esqueleto (`UDashboardPanel` + `DashboardSubMenu`).
5. Cabecera:
   - `useBudgetHeader.ts` y `useBudgetClientSelect.ts`. Este último reutiliza `clientsRepository().getClients({ page, limit, name })` y expone la opción fija, `searchTerm` con debounce de 300 ms, `loadMore`, `hasMore` y `loading`; los errores van a `useErrorToast`.
   - `BudgetClientSelect.vue`: `USelectMenu` con `ignore-filter` y `v-model:search-term`, y `useInfiniteScroll` sobre `viewportRef`.
   - `BudgetHeader.vue`.
   - Verificación MCP intermedia.
6. Catálogo:
   - `useBudgetCatalog.ts`: `products`, `categories`, `description`, `categoryId`, `loadMore`, `hasMore` y `loading`; al cambiar un filtro espera 300 ms, resetea a la página 1 y vuelve a pedir.
   - `BudgetCatalogPricesPopover.vue`.
   - `BudgetCatalogItem.vue`.
   - `BudgetCatalog.vue`, con scroll infinito sobre el contenedor de la lista.
7. `BudgetLinesPanel.vue` con el estado vacío, y montaje del grid de dos columnas en la página.
8. Documentación `docs/budgets-endpoints.md`: contexto, los dos contratos, query, orden, ejemplo de respuesta, flag de mocks y fuera de alcance.
9. Verificación MCP completa y pulido: `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] El menú lateral muestra «Generar Presupuesto» después de Productos, para admin y comercial, y navega a `/budgets/new`.
- [ ] `/budgets/new` sin sesión redirige a `/login`. Con un rol no permitido redirige a `/`.
- [ ] El select de cliente arranca con «Pendiente de alta (a mi nombre)» seleccionado y el tag «Pendiente de alta» junto al label.
- [ ] Pulsar la X del tag deja el cliente vacío.
- [ ] Al hacer scroll hasta el final del desplegable de clientes se pide la página siguiente (`/prospecting-maps/clients?page=2&limit=10`) y se añaden los resultados.
- [ ] Escribir en el buscador del select pide `/prospecting-maps/clients?page=1&limit=10&name=<término>` (con debounce) y sustituye los resultados. La opción fija sigue la primera.
- [ ] «Fecha» arranca en hoy y «Válido hasta (7 días)» muestra fecha + 7, deshabilitado. Al cambiar la fecha se recalcula.
- [ ] El catálogo muestra primero los productos con `isPromotion: true`.
- [ ] Escribir «merme» deja solo «Mermelada de Naranja Amarga». Al limpiar vuelve el listado completo.
- [ ] Elegir una categoría filtra por ella, y «Todas las categorías» quita el filtro. El filtro se combina con el buscador.
- [ ] El scroll del listado carga la página siguiente hasta agotar `total`.
- [ ] Los nombres largos se cortan con elipsis y el formato aparece debajo.
- [ ] El ojo abre un popover con Tarifa, Máximo, Mínimo (rojo), Precio moda (verde) y Stock (tag), con importes en formato es-ES y €.
- [ ] Con `NUXT_PUBLIC_USE_BUDGET_MOCKS=true` el catálogo y las categorías salen del mock, sin peticiones de red a `/budgets/*`.
- [ ] Con `NUXT_PUBLIC_USE_BUDGET_MOCKS=false` se llama a `/budgets/catalog` y `/budgets/catalog/categories`. Si fallan, se muestra un toast de error.
- [ ] Existen `// TODO` de retirada de mocks en `budgetCatalogMock.ts`, `budgetCatalogRepository.ts` y `nuxt.config.ts`.
- [ ] La card «Líneas del presupuesto» muestra «Añade productos desde el catálogo para empezar».
- [ ] En móvil las columnas se apilan sin desbordes. Claro y oscuro se ven bien y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** endpoint nuevo `GET /budgets/catalog` con precios, stock, categoría, promoción y formato. `prospecting-maps/products` no trae esos datos.
- **Sí:** las categorías vienen de un endpoint (`GET /budgets/catalog/categories`), no de una constante en el front.
- **Sí:** la flag `useBudgetMocks` cubre solo catálogo y categorías. Los clientes usan siempre el endpoint real, reutilizando `clientsRepository` sin duplicar infra.
- **Sí:** la opción fija «Pendiente de alta (a mi nombre)» es la primera y está seleccionada por defecto, como en el diseño.
- **Sí:** scroll infinito en el select de cliente (limit 10) y en el catálogo (limit 20). Se hace con `useInfiniteScroll` de `@vueuse/core`, añadido como dependencia directa.
- **Sí:** el orden «promociones primero» lo da el backend (o el mock). El front no reordena para no romper la paginación.
- **Sí:** el popover de precios se abre con clic (`UPopover`), no al pasar el ratón, para que funcione en táctil.
- **Sí:** «Válido hasta» se calcula como fecha + 7 días y no es editable (aparece deshabilitado en el diseño).
- **Sí:** `formatCurrency` en `shared/utils`, en es-ES con EUR (por ejemplo «45,00 €»).
- **Sí:** ruta `/budgets/new`, que deja `/budgets` libre para un futuro listado.
- **No:** barra inferior de acciones y resumen compacto, ni persistencia.
- **No:** refresco de precios ERP en tiempo real.

## Risks

| Risk                                                             | Mitigation                                                                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| El backend implemente un contrato de catálogo distinto           | El contrato queda fijado en `docs/budgets-endpoints.md`; el cambio queda aislado en infra y domain      |
| La búsqueda con debounce y la carga de más páginas se cruzan     | Al cambiar un filtro se resetea la página y se descartan las respuestas obsoletas por un id de petición |
| `viewportRef` de `USelectMenu` cambie en otra versión de Nuxt UI | Versión fijada a 4.12.0; verificado que se expone en `SelectMenu.vue`                                   |
| La opción «Pendiente de alta» no tiene cliente real              | Aceptado: es una opción local; el alta del cliente queda fuera de alcance                               |

## What is **not** in this spec

- Líneas del presupuesto, precios por línea, descuentos y resumen (SPEC 06).
- Ver, WhatsApp, Email, PDF y la barra de resumen inferior.
- Persistencia del presupuesto y alta de clientes pendientes.
- Precios ERP en tiempo real.
- Tests automatizados.
