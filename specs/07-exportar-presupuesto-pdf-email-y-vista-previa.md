# SPEC 07 — Exportar presupuesto: PDF, email y vista previa

> **Status:** Aprobado
> **Depends on:** SPEC 05, SPEC 06
> **Date:** 2026-11-04
> **Objective:** Añadir a `/budgets/new` una barra inferior fija con resumen compacto y las acciones Ver (modal con el PDF), Email (descarga + `mailto:`) y PDF (descarga), generando el documento en cliente con pdfmake.

## Why this spec exists

SPEC 06 deja el presupuesto completo en pantalla, pero no hay forma de sacarlo de la app. Su banner de errores ya avisa de que «No se puede descargar ni enviar el presupuesto hasta corregirlas». Esta spec añade esas acciones y hace cumplir ese bloqueo (diseño de la barra en `references/4-productos-seleccionados.png`).

La librería elegida es **pdfmake**: es declarativa como `@react-pdf/renderer` (la que usa el equipo en proyectos React), genera texto vectorial, pagina tablas repitiendo la cabecera y no depende de ningún framework. Se carga con import dinámico solo al usarla, para no engordar el bundle inicial ni romper el SSR.

El backend no tiene endpoint de envío de correo y el cliente no tiene email en el dominio, así que «Email» descarga el PDF y abre el cliente de correo del usuario con `mailto:`. El envío real desde backend queda para otra spec.

## Scope

**In:**

- Dependencia `pdfmake` (y `@types/pdfmake` en dev), cargada con `import()` dinámico solo en cliente.
- PDF A4 vertical, maquetación simple:
  - **Arriba:** logo de la empresa (`public/company-logo.png`, la versión clara, la misma que usa `CompanyLogo` en modo claro).
  - **Datos del presupuesto**, en pares etiqueta/valor:
    - Cliente: `client.name` del cliente seleccionado, o «Pendiente de alta» si es la opción pendiente.
    - Fecha: `dd/mm/aaaa`.
    - Válido hasta: `dd/mm/aaaa`.
    - A la atención de: solo si no está vacío. Si está vacío, la fila no aparece.
  - **Tabla de productos** con las columnas Producto, Cant., Empaquetado, Precio, Dto ERP %, Dto %, Dto € y Subtotal. Sin tags T/Libre, sin stock ni errores. La fila de cabecera se repite en cada página.
  - **Resumen**, alineado a la derecha e igual que en la página: Subtotal líneas, Dto. general (solo si es > 0), Base imponible, IVA (21%) y Total en el color primario.
- Nombre del fichero: `presupuesto-{cliente}-{fecha}.pdf`, con el cliente en slug (minúsculas, sin tildes, guiones) y la fecha `YYYY-MM-DD`. Ejemplo: `presupuesto-pendiente-de-alta-2026-11-04.pdf`.
- Barra inferior **fija** en la página `/budgets/new`:
  - Izquierda: resumen compacto con Subtotal, Base, IVA y TOTAL (TOTAL destacado en el color primario, o en rojo si hay errores). En móvil solo se muestra el TOTAL.
  - Derecha: botones **Ver**, **Email** y **PDF** (PDF en color primario), como en el diseño. **WhatsApp no se incluye.**
- Bloqueo de las tres acciones. Los botones están desactivados y muestran un tooltip con el motivo cuando:
  - No hay líneas: «Añade productos al presupuesto para poder exportarlo».
  - Hay errores (`hasErrors`, bajo mínimo o sobre stock): «Corrige los errores del presupuesto para poder exportarlo».
  - No hay cliente seleccionado (`client === null`): «Selecciona un cliente para poder exportar el presupuesto».
  - Si se cumplen varios, se muestra el primero en ese orden.
- **Ver:** abre un `UModal` con el PDF real incrustado en un `<iframe>` (blob URL de `pdfmake.getBlob`). El pie lleva «Descargar PDF» y «Cerrar». La URL se libera (`URL.revokeObjectURL`) al cerrar el modal.
- **PDF:** genera y descarga el fichero.
- **Email:** descarga el PDF y abre `mailto:` sin destinatario, con:
  - Asunto: «Presupuesto Nicolás y Valero - {cliente}».
  - Cuerpo breve con el total y la fecha de validez, avisando de que se adjunta el PDF.
  - Un toast informativo: «Se ha descargado el PDF. Adjúntalo al correo antes de enviarlo».
- Estado de carga en el botón mientras se genera el PDF y errores de generación mostrados con `useErrorToast`.
- Textos en `budgets.es.ts`.
- Modo claro/oscuro en la barra y el modal (el PDF siempre es claro).
- Verificación de interfaz con el MCP de Playwright.

**Out of scope (for future specs):**

- WhatsApp.
- Envío del email desde backend (endpoint, destinatario automático, PDF adjunto sin intervención del usuario).
- Más datos en la cabecera del PDF (datos fiscales de empresa y cliente, número de presupuesto, comercial…).
- Aviso o condiciones legales al pie del PDF.
- Numeración de páginas y otros pies de página.
- Tipografía corporativa en el PDF (se usa la Roboto que trae pdfmake).
- Guardar o persistir el presupuesto.
- Tests automatizados.

## Data model

```ts
// domain/BudgetDocument.ts
// Instantánea del presupuesto lista para exportar. No depende de pdfmake ni de Nuxt.
type BudgetDocumentLine = {
  description: string
  quantity: number
  packaging: string
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
  subtotal: number // calculateLineSubtotal(line)
}

type BudgetDocument = {
  clientName: string // client.name, o el texto «Pendiente de alta»
  date: string // 'YYYY-MM-DD'
  validUntil: string // 'YYYY-MM-DD'
  attention: string | null // null si está vacío → la fila no se pinta
  lines: BudgetDocumentLine[]
  summary: Pick<
    BudgetSummary,
    'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'vat' | 'total'
  >
}

type BuildBudgetDocumentInput = {
  client: BudgetClientOption
  pendingClientName: string // t('budgets.header.pendingTag')
  date: string
  validUntil: string
  attention: string
  lines: BudgetLine[]
  summary: BudgetSummary
}

// buildBudgetDocument(input: BuildBudgetDocumentInput): BudgetDocument
// buildBudgetFileName(document: BudgetDocument): string  // 'presupuesto-{slug}-{date}.pdf'

// domain/budgetExport.ts
type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient'

// resolveBudgetExportBlockReason({ linesCount, hasErrors, client }): BudgetExportBlockReason | null
// Orden de prioridad: noLines → hasErrors → noClient. null = acciones habilitadas.
```

Capa UI (presentación del PDF, no es dominio porque depende del formato de pdfmake):

```ts
// ui/pdf/buildBudgetPdfDefinition.ts
// Función pura: BudgetDocument + logo en data URL + textos → TDocumentDefinitions de pdfmake.
type BudgetPdfTexts = {
  client: string
  date: string
  validUntil: string
  attention: string
  columns: Record<
    | 'product'
    | 'quantity'
    | 'packaging'
    | 'price'
    | 'erpDiscount'
    | 'discountPercent'
    | 'discountAmount'
    | 'subtotal',
    string
  >
  summary: Record<'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'vat' | 'total', string>
}

// buildBudgetPdfDefinition(document: BudgetDocument, logoDataUrl: string, texts: BudgetPdfTexts): TDocumentDefinitions

// ui/pdf/budgetPdfTheme.ts
// BUDGET_PDF_PRIMARY_COLOR: hex equivalente a copri-500 (pdfmake no admite oklch).
```

Conventions:

- Importes con `formatCurrency` y fechas con `formatInputDate` (`app/modules/shared/utils`), igual que en pantalla.
- El logo se convierte a data URL en tiempo de ejecución (`fetch('/company-logo.png')` → `FileReader`), una vez por sesión, en el composable.
- Los textos del PDF salen de i18n; la función de maquetación no llama a `useI18n`.

## Implementation plan

1. Instalar `pdfmake` y `@types/pdfmake` con pnpm. Comprobar que `pnpm dev` y `pnpm build` arrancan sin cambios visibles.
2. Dominio:
   - `domain/BudgetDocument.ts` con `buildBudgetDocument` y `buildBudgetFileName` (slug sin tildes).
   - `domain/budgetExport.ts` con `resolveBudgetExportBlockReason`.
   - Exportarlos desde el barrel. Comprobación manual con los datos de la captura 4.
3. i18n en `budgets.es.ts`: bloque `export` con botones (Ver, Email, PDF, Descargar PDF, Cerrar), título del modal, motivos de bloqueo, textos del PDF, asunto y cuerpo del email y toast de descarga.
4. `ui/pdf/budgetPdfTheme.ts` y `ui/pdf/buildBudgetPdfDefinition.ts`: logo, datos (fila de contacto condicional), tabla con `headerRows: 1` y resumen con Dto. general condicional.
5. `ui/composables/useBudgetPdf.ts`:
   - Carga perezosa de pdfmake y sus fuentes (`vfs_fonts`), cacheada tras la primera vez.
   - Carga del logo a data URL, cacheada.
   - `generateBlob(document)`, `download(document)` y `sendByEmail(document)` (descarga + `mailto:` + toast).
   - `loading` y gestión de errores con `useErrorToast`.
6. `BudgetPreviewModal.vue`: `UModal` con `<iframe>` sobre el blob URL, pie con «Descargar PDF» y «Cerrar», y liberación de la URL al cerrar.
7. `BudgetActionsBar.vue`: resumen compacto (solo TOTAL en móvil), botones Ver, Email y PDF, `disabled` + `UTooltip` con el motivo y `loading` en el botón que esté generando.
8. Montar en `app/pages/(dashboard)/budgets/new.vue`:
   - Construir el `BudgetDocument` con un `computed` a partir de `useBudgetHeader` y `useBudgetLines`.
   - Calcular el motivo de bloqueo.
   - Colocar la barra fija en la parte inferior del panel (slot `#footer` de `UDashboardPanel`; si no encaja con el layout, contenedor `sticky bottom-0`) y conectar el modal.
   - Verificación MCP intermedia.
9. Verificación MCP completa y pulido: `pnpm lint` y `pnpm format`.

## Acceptance criteria

- [ ] Al cargar `/budgets/new`, pdfmake no aparece en las peticiones de red; se descarga solo al pulsar Ver, Email o PDF por primera vez.
- [ ] La barra inferior queda fija al hacer scroll y muestra Subtotal, Base, IVA y TOTAL con los mismos importes que el resumen de la card (captura 4: 256,25 € / 256,25 € / 53,81 € / 310,06 €).
- [ ] En el viewport móvil la barra muestra solo el TOTAL y los tres botones, sin desbordar.
- [ ] La barra no tiene botón de WhatsApp.
- [ ] Sin líneas, los tres botones están desactivados y el tooltip dice «Añade productos al presupuesto para poder exportarlo».
- [ ] Con una línea bajo mínimo o sobre stock, los tres botones están desactivados y el tooltip dice «Corrige los errores del presupuesto para poder exportarlo»; al corregirla se activan.
- [ ] Sin cliente seleccionado (tras quitarlo con la X) y con líneas válidas, los botones están desactivados con el tooltip «Selecciona un cliente para poder exportar el presupuesto».
- [ ] Pulsar PDF descarga `presupuesto-pendiente-de-alta-2026-11-04.pdf` con el cliente por defecto y la fecha de hoy.
- [ ] El PDF muestra arriba el logo claro y debajo Cliente, Fecha y Válido hasta en `dd/mm/aaaa`.
- [ ] Con «A la atención de» vacío, la fila de contacto no aparece; con un valor, aparece con ese valor.
- [ ] La tabla del PDF tiene las columnas Producto, Cant., Empaquetado, Precio, Dto ERP %, Dto %, Dto € y Subtotal, con los mismos valores que la tabla de la página.
- [ ] El resumen del PDF coincide con el de la página, y la fila Dto. general solo aparece cuando es > 0.
- [ ] Con suficientes líneas para ocupar dos páginas, la cabecera de la tabla se repite en la segunda.
- [ ] El texto del PDF se puede seleccionar (no es una imagen).
- [ ] Pulsar Ver abre un modal con el PDF incrustado; «Descargar PDF» del pie descarga el mismo fichero y «Cerrar» cierra el modal.
- [ ] Pulsar Email descarga el PDF, abre `mailto:` con el asunto «Presupuesto Nicolás y Valero - Pendiente de alta» y un cuerpo con el total y la fecha de validez, y muestra el toast «Se ha descargado el PDF. Adjúntalo al correo antes de enviarlo».
- [ ] Mientras se genera el PDF, el botón pulsado muestra estado de carga y no se puede volver a pulsar.
- [ ] Si la generación falla (p. ej. el logo no carga), aparece un toast de error y la página sigue funcionando.
- [ ] Claro y oscuro se ven bien en la barra y el modal, y la consola no muestra errores (verificación MCP).
- [ ] `pnpm lint` y `pnpm format` terminan sin errores.

## Decisions

- **Sí:** pdfmake en cliente con import dinámico. Es declarativo como react-pdf, genera texto vectorial y pagina tablas sin infraestructura de servidor.
- **No:** `@react-pdf/renderer` sin JSX. Metería React y su reconciler en una app Vue.
- **No:** html2canvas / html2pdf. Genera una imagen, corta filas entre páginas y falla con los colores `oklch()` de Tailwind 4 y Nuxt UI 4.
- **No:** Playwright, Puppeteer o Gotenberg en servidor. Máxima fidelidad, pero exige infraestructura que esta maquetación simple no justifica.
- **No:** `window.print()`. El resultado depende del navegador y no controla el nombre del fichero.
- **Sí:** «Ver» muestra el PDF real en un `<iframe>`, no una réplica HTML. Lo que se ve es exactamente lo que se descarga y solo hay una maquetación que mantener.
- **Sí:** Email con descarga + `mailto:`. El backend no tiene endpoint de envío y el cliente no tiene email; `mailto:` no permite adjuntar, por eso se descarga antes y se avisa con un toast.
- **No:** endpoint `POST /budgets/email` con mock. Se deja para cuando backend lo defina.
- **Sí:** las tres acciones (también Ver) se desactivan con errores o sin líneas, con tooltip del motivo. Cumple el bloqueo anunciado en el banner de SPEC 06.
- **Sí (derivada):** también se desactivan sin cliente seleccionado, porque Cliente es obligatorio (`Cliente *`) y el PDF lo necesita.
- **Sí:** la tabla del PDF incluye Dto ERP %. Sin ella, Precio × Cant. con los descuentos visibles no cuadraría con el Subtotal en las líneas con descuento ERP.
- **No:** mostrar en el PDF el precio con el Dto ERP ya aplicado. Se prefirió mantener las columnas de pantalla.
- **Sí:** cliente «Pendiente de alta» con ese texto literal y fila de contacto oculta si está vacía.
- **Sí:** el nombre del cliente en el PDF es `client.name`, sin la población que añade el label del select.
- **Sí:** logo en su versión clara siempre. El PDF tiene fondo blanco independientemente del tema de la app.
- **Sí:** `BudgetDocument` en `domain/` (instantánea pura) y la definición de pdfmake en `ui/pdf/` (formato de presentación). El dominio no conoce pdfmake.
- **Sí:** barra fija con resumen compacto, como en el diseño; en móvil solo el TOTAL.
- **No:** WhatsApp, anulado por ahora.
- **No:** fuente corporativa, numeración de páginas ni aviso al pie. Maquetación simple; se ampliará en otra spec.

## Risks

| Risk                                                                       | Mitigation                                                                                           |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| pdfmake + fuentes pesan ~1 MB                                              | Import dinámico al primer uso; no entra en el bundle inicial                                         |
| pdfmake accede a APIs del navegador y rompe el SSR                         | Solo se importa dentro de los handlers de los botones, que únicamente se ejecutan en cliente         |
| El visor de PDF en `<iframe>` es limitado en iOS Safari (primera página)   | Aceptado: el pie del modal tiene «Descargar PDF» para verlo completo                                 |
| Abrir `mailto:` justo después de la descarga la cancela en algún navegador | Se lanza la descarga primero y el `mailto:` después, con un anchor; se verifica en Chrome con el MCP |
| `mailto:` sin cliente de correo configurado no hace nada                   | El PDF ya está descargado y el toast indica adjuntarlo; el usuario puede enviarlo desde su webmail   |
| El cuerpo del `mailto:` es demasiado largo para algunos clientes           | Cuerpo breve (total y validez), codificado con `encodeURIComponent`                                  |
| pdfmake no admite colores `oklch()`                                        | Color primario como hex en `budgetPdfTheme.ts`                                                       |
| Las blob URLs de la vista previa se acumulan en memoria                    | `URL.revokeObjectURL` al cerrar el modal                                                             |

## What is **not** in this spec

- WhatsApp.
- Envío del email desde backend.
- Más datos en la cabecera del PDF, aviso legal al pie, numeración de páginas y fuente corporativa.
- Persistencia del presupuesto.
- Tests automatizados.
