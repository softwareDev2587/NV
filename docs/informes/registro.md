# Registro de informes de novedades

Traza de lo que lleva cada informe de novedades para el cliente. Antes de preparar uno nuevo, lee este archivo: **lo que figura aquí ya se ha comunicado y no se repite**. El proceso completo está en la skill `informe-novedades` (`.claude/skills/informe-novedades/SKILL.md`).

Los informes se guardan en esta carpeta como `Informe-nyv-AAAA-MM-DD.pdf`. El contenido de cada uno estaba en `scripts/novedades/contenido.mjs` en el momento de generarlo; el de los informes anteriores se recupera con `git show <commit>:scripts/novedades/contenido.mjs`.

**Punto de partida del siguiente informe:** commit `405fe57` (informe 2). Las novedades nuevas son las posteriores a ese commit.

---

## Informe 2 — 2026-11-19

- **Archivo:** `Informe-nyv-2026-11-19.pdf`
- **Cubre:** desde el informe 1 hasta el commit `405fe57` (merge de la SPEC 24).
- **Specs incluidas:** 18, 20 y 24, más los ajustes sueltos de abajo.

### Incluido

| Sección                       | Tarjetas                                                                                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recomendador de productos     | De la carta a los productos · Fotos o PDF de la carta · Espera guiada · Se puede cancelar · Análisis de la carta · Platos detectados · Directos y sugeridos · Crear presupuesto                   |
| Presupuestos: modos de venta  | Venta por kilos, cajas o unidades · Cajas, unidades y kilos calculados · Selector solo cuando hace falta · Precio por kilo o por unidad · Equivalencia a la vista · Errores señalados en la línea |
| Presupuestos: el PDF renovado | PDF horizontal con cabecera de empresa · Tarjeta de cliente · Todas las columnas del ERP · Pie legal en todas las páginas · Importes guardados, sin recalcular · Vista previa, descarga y correo  |
| Mejoras y ajustes             | Menú lateral más fluido · Menú según tu perfil · IVA real en productos · Referencia siempre a la vista · Gestión Comercial para administradores                                                   |

### Excluido a propósito

- **SPEC 19 (seguridad):** sin efecto visible para el cliente.
- **SPEC 21, 22 y 23 (refactors):** cambios internos de código.
- **Cliente libre en el presupuesto** (commit `468338a`): el backend lo rechaza con `400 BUDGET_INVALID` (SPEC 24), así que guardar falla. Anunciarlo cuando el backend lo admita.
- Cambios de proveedor de IA del recomendador (Gemini y vuelta a OpenRouter): internos.

---

## Informe 1 — 2026-11-08

- **Archivo:** `Novedades-NV-actualizado.pdf` (anterior a la convención de nombres; no está en esta carpeta).
- **Cubre:** hasta la SPEC 17. Contenido recuperable con `git show 1bec726:scripts/generate-novedades-pdf.mjs`.

### Incluido

| Sección                               | Tarjetas                                                                                                                                                                                                                                                                                                          |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Presupuestos                          | Generar presupuesto · Catálogo por familias · Líneas y descuentos · Elige el precio en un clic · Precio mínimo protegido · Ver, PDF y Email · Listado de presupuestos · Familia en productos                                                                                                                      |
| Presupuestos: guardado y datos reales | Guardar presupuestos · Datos reales de la empresa · IVA por producto · Importes exactos al céntimo · Estados En vigor y Caducado · Avisos que explican el bloqueo · Vista previa con indicador · Limpiar filtros del catálogo                                                                                     |
| Usuarios y acceso                     | Editar usuarios · Inicio directo                                                                                                                                                                                                                                                                                  |
| Reclamaciones de clientes             | Albarán por serie y número · Unidades afectadas · Fotos desde el móvil · Descripción con contador · Sin reclamaciones duplicadas · Errores claros                                                                                                                                                                 |
| Panel de incidencias                  | Comentarios internos · Datos de cliente completos · Fotos siempre accesibles · Mensajes comprensibles                                                                                                                                                                                                             |
| Mejoras y ajustes                     | Login rediseñado · Mejor contraste del color · Botones y modales más cómodos · Incidencias más fáciles de priorizar · Presupuestos más despejados · Tema claro y oscuro unificado · Usuarios más legibles · Accesibilidad y menú · Pie de tabla más claro · Filtros más fáciles de limpiar · Etiquetas coherentes |

### Excluido

Sin registro: el informe 1 se hizo antes de llevar esta traza.
