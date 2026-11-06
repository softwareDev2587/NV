# SPEC 14 — Feedback de exportación, carga del listado y estados de presupuestos

> **Status:** implementado
> **Depends on:** SPEC 07, SPEC 08, SPEC 09
> **Date:** 2026-11-06
> **Objective:** Que se entienda por qué no se puede exportar un presupuesto, que se vea que el PDF del listado se está generando y que los estados se muestren como «En vigor» / «Caducado».

## Scope

**In:**

- **Formulario:** aviso visible con el motivo de bloqueo sobre la barra de acciones (además del tooltip), con `aria-describedby` en los botones.
- **Listado:** `loadingBudgetId` en `useBudgetPreview`; spinner y atenuado en la fila que se abre; bloqueo de clics en todas las filas mientras se genera; texto `sr-only` «Generando vista previa…».
- **Estados:** etiquetas `in_progress` → «En vigor», `finished` → «Caducado». El contrato, el DTO, el filtro y los colores no cambian.
- **Documentación:** `docs/budgets-flujo-funcional.md` (glosario, RN-24, RN-28, RN-29, RN-30 y P10).

**Out of scope:** derivar el estado de `validUntil`, renombrar los valores del contrato, tests automatizados.

## Implementation plan

1. `BudgetActionsBar.vue`: aviso inline con `blockMessage`.
2. `useBudgetPreview.ts`, `budgets/index.vue` y `BudgetsTable.vue`: indicador y bloqueo de clics por fila.
3. `budgets.es.ts`: textos de estado y `openingPreview`.
4. **Documentación:** actualizar `docs/budgets-flujo-funcional.md` con los cambios anteriores.

## Acceptance criteria

- [ ] Con los botones desactivados se ve el motivo (sin líneas, con errores, sin cliente, sin comercial); al poder exportar desaparece.
- [ ] Al pulsar una fila del listado, su número muestra un spinner y ninguna fila responde a clics hasta abrirse la vista previa o fallar.
- [ ] La columna Estado y el filtro muestran «En vigor» y «Caducado»; el filtro sigue enviando `in_progress` / `finished`.
- [ ] `docs/budgets-flujo-funcional.md` refleja los tres cambios.
- [ ] `eslint` y `prettier` sin errores.
