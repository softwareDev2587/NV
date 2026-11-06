# SPEC 13 — Familias de producto en el catálogo del presupuesto

> **Status:** implementado
> **Depends on:** SPEC 05, SPEC 09
> **Date:** 2026-11-06
> **Objective:** Rellenar el select de categorías del catálogo de «Generar presupuesto» con las familias de producto reales del backend (`GET /prospecting-maps/product-families`) y adaptar el módulo `products` al contrato nuevo (`family`, `familyId`).

## Why this spec exists

Backend ha añadido la categoría de primer nivel (familia) a los productos: un endpoint nuevo `GET /prospecting-maps/product-families`, el campo `family` en cada producto y el filtro `familyId` en `GET /prospecting-maps/products`. El select del catálogo salía de un mock (`/budgets/catalog/categories`, que nunca llegó a existir).

## Scope

**In:**

- **Módulo `products`:** DTO `ProductFamilyDto`, tipo de dominio `ProductFamily` + `PRODUCT_FAMILY_NONE`, `family` en `ProductDto`/`Product`, `familyId` en `ProductsQuery`, ruta `families` y `productsRepository().getFamilies()`.
- **Tabla de productos:** columna «Familia» (`family?.name ?? 'Sin categoría'`).
- **Catálogo de presupuestos:** `getCategories` delega en `getFamilies()` (siempre real, también con mocks); opciones «Todas las categorías», una por familia y «Sin categoría» (`none`) al final; familias cacheadas por sesión.
- Se retira `GET /budgets/catalog/categories`, su mock y `BudgetCategoryDto`.
- **Documentación:** `docs/budgets-flujo-funcional.md` y `docs/budgets-endpoints.md`.

**Out of scope:**

- Sustituir el listado del catálogo (`/budgets/catalog`, con precios) por `/prospecting-maps/products`, que no trae precios, `isPromotion`, `erpDiscount` ni `packaging`.
- Selector de familia en la página de productos.
- Tests automatizados.

## Implementation plan

1. Infra y dominio de `products` (DTO, query, ruta, repositorio, `ProductFamily`).
2. Repositorio del catálogo de presupuestos: categorías desde familias; limpieza de mock, ruta y DTO obsoletos.
3. UI: opción «Sin categoría», caché de familias en `useBudgetCatalog`, columna «Familia» en `ProductsTable`.
4. **Documentación:** actualizar `docs/budgets-flujo-funcional.md` (§ endpoints, catálogo, mocks, errores) y `docs/budgets-endpoints.md` (categorías = familias y petición a backend para `categoryId`).
5. Verificación: `pnpm lint` y `pnpm format`; con el backend real, el select lista las familias.

## Acceptance criteria

- [ ] El select del catálogo muestra «Todas las categorías», las familias por nombre y «Sin categoría» al final.
- [ ] Las familias se piden una sola vez por sesión.
- [ ] «Todas las categorías» no envía `categoryId`; «Sin categoría» envía `none`; una familia envía su UUID; al cambiar, la lista vuelve a la página 1.
- [ ] La tabla de productos muestra la familia o «Sin categoría».
- [ ] Un 401/403 en las familias muestra el toast de error habitual.
- [ ] Los dos documentos de presupuestos reflejan el cambio (sin `/budgets/catalog/categories`).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** categorías siempre reales aunque el catálogo siga en mock. Con mocks, filtrar por una familia real devuelve una lista vacía (los ids del mock no son UUID); es temporal hasta que `/budgets/catalog` exista.
- **Sí:** `BudgetCategory` se mantiene como tipo de la UI de presupuestos; se construye desde `ProductFamily`.
- **No:** reutilizar `/prospecting-maps/products` para el catálogo: faltan precios.

## Risks

| Risk                                                                | Mitigation                                                     |
| ------------------------------------------------------------------- | -------------------------------------------------------------- |
| `/budgets/catalog` real podría no aceptar UUID de familia ni `none` | Petición explícita a backend en `docs/budgets-endpoints.md` §3 |
