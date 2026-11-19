---
name: informe-novedades
description: Genera el informe PDF de novedades y mejoras para el cliente (Nicolás y Valero) con el aspecto de marca ya acordado, incluyendo solo lo posterior al último informe. Úsala cuando pidan un informe de novedades, un resumen de cambios para el cliente, el PDF de mejoras o «sacar el informe», aunque no digan «skill».
---

# Informe de novedades para el cliente

Produce `docs/informes/Informe-nyv-AAAA-MM-DD.pdf`: un A4 vertical con el logo, una portada breve y secciones de tarjetas con icono. **Solo lleva lo nuevo desde el último informe**, nunca el acumulado.

## Archivos

| Archivo                                    | Para qué                                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `scripts/generate-novedades-pdf.mjs`       | Genera el PDF (maquetación, colores, tarjetas). **No se toca para cambiar el contenido.**          |
| `scripts/novedades/contenido.mjs`          | El contenido: `PORTADA`, las listas de tarjetas y `SECCIONES`. Es lo único que se edita.           |
| `docs/informes/registro.md`                | Traza de lo que lleva cada informe y de lo que se dejó fuera. Se lee antes y se actualiza después. |
| `docs/informes/Informe-nyv-AAAA-MM-DD.pdf` | Los informes generados.                                                                            |

## Proceso

### 1. Delimitar qué es nuevo

1. Lee `docs/informes/registro.md`. Toma el **commit de partida** que indica arriba («Punto de partida del siguiente informe») y apunta todo lo ya incluido y lo excluido a propósito: no se repite.
2. Lista lo posterior al commit de partida:
   - `git log --format='%h %ad %s' --date=short <commit>..HEAD`
   - `ls specs` y lee la cabecera y el alcance de las specs nuevas. Los commits con `(SPEC NN)` las enlazan.
3. Si lo nuevo es una ampliación de algo ya informado (p. ej. «IVA por producto» ya estaba), descríbelo como ampliación, no como novedad de cero.

### 2. Filtrar lo que ve el cliente

- **Entra:** lo que un usuario nota en pantalla, en un PDF o en un flujo: funcionalidades, cambios de comportamiento, pantallas nuevas, mejoras de uso.
- **No entra:** refactors, limpieza, tipos, seguridad interna, cambios de proveedor de IA, tests, documentación, specs de planificación.
- **No se anuncia lo que aún no funciona** (p. ej. una función que el backend rechaza). Anótalo como excluido en el registro para anunciarlo cuando funcione.
- Confirma cada tarjeta contra la spec o el código. No inventes capacidades.
- Ante la duda de si algo debe entrar, pregunta al usuario antes de generar.

### 3. Escribir el contenido en `scripts/novedades/contenido.mjs`

Sustituye el contenido del informe anterior; no lo acumules.

- Tarjeta: `{ icon, title, text }`.
  - `icon`: nombre de un icono de Lucide (`@iconify-json/lucide`). Si no existe, el script falla con «Icono lucide desconocido».
  - `title`: corto, 2–6 palabras.
  - `text`: 1–2 frases, unos 120–200 caracteres, en español, en lenguaje de cliente (qué puede hacer, no cómo está hecho). Sin jerga técnica ni nombres de campos o endpoints.
- Cada sección: `{ icon, title, subtitle, cards, eyebrow?, pageBreak? }` dentro de `SECCIONES`.
  - Pon las tarjetas de dos en dos: una cantidad impar deja la última fila con un hueco.
  - `eyebrow` solo en la primera sección («Nuevas funcionalidades»).
  - `pageBreak: true` empieza la sección en página nueva.
- `PORTADA.intro`: una o dos frases que resuman lo nuevo de este informe, sin decir «acumulado».
- Agrupa por área funcional (Recomendador, Presupuestos…) y deja las cosas pequeñas en una sección final «Mejoras y ajustes».

### 4. Generar

```bash
node scripts/generate-novedades-pdf.mjs                       # fecha de hoy, en docs/informes/
node scripts/generate-novedades-pdf.mjs --fecha 2026-11-19    # fecha concreta
node scripts/generate-novedades-pdf.mjs --salida ~/Desktop    # otra carpeta
```

El nombre sale siempre como `Informe-nyv-AAAA-MM-DD.pdf`. Si ya existe uno de esa fecha, se sobrescribe: no lo hagas sin avisar al usuario.

### 5. Revisar el resultado visualmente

No des el informe por bueno sin verlo. No hay `pdftoppm` en este entorno: renderiza con pdfjs y el canvas que ya trae pnpm.

```bash
cat > "$TMPDIR/render.mjs" <<'EOF'
import { createRequire } from 'node:module'
import fs from 'node:fs'
const [, , project, pdf, outPrefix] = process.argv
const require = createRequire(`${project}/package.json`)
const { createCanvas } = require(`${project}/node_modules/.pnpm/@napi-rs+canvas@1.1.0/node_modules/@napi-rs/canvas`)
const pdfjs = await import(require.resolve('pdfjs-dist/legacy/build/pdf.mjs'))
const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(pdf)), isEvalSupported: false }).promise
console.log('páginas', doc.numPages)
for (let i = 1; i <= doc.numPages; i++) {
  const page = await doc.getPage(i)
  const vp = page.getViewport({ scale: 1.3 })
  const canvas = createCanvas(vp.width, vp.height)
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp, canvas }).promise
  fs.writeFileSync(`${outPrefix}-${i}.png`, canvas.toBuffer('image/png'))
}
EOF
node "$TMPDIR/render.mjs" "$PWD" docs/informes/Informe-nyv-AAAA-MM-DD.pdf "$TMPDIR/pag"
```

Si la versión de `@napi-rs/canvas` del store de pnpm cambió, ajusta esa ruta (`ls node_modules/.pnpm | grep napi-rs+canvas`). Abre cada PNG con Read y comprueba:

- Ninguna cabecera de sección queda sola al final de una página, sin sus tarjetas. Si pasa, pon `pageBreak: true` en esa sección.
- Las tarjetas no se cortan entre páginas, no hay texto desbordado y la última página no queda con una sola fila suelta (reparte las secciones).
- Los iconos se ven y el logo y el pie («Nicolás y Valero · Novedades y mejoras», `n / total`) están en su sitio.
- La fecha de la portada es la de la opción `--fecha`.

### 6. Actualizar el registro

En `docs/informes/registro.md`, añade **arriba** (informe más reciente primero) una entrada nueva con:

- el archivo generado y la fecha;
- hasta qué commit cubre (`git rev-parse --short HEAD`) y las specs incluidas;
- las tarjetas incluidas por sección;
- lo excluido a propósito y el motivo.

Actualiza también la línea «Punto de partida del siguiente informe» con ese commit.

### 7. Cerrar

- `npx prettier --write scripts/novedades/contenido.mjs scripts/generate-novedades-pdf.mjs docs/informes/registro.md`
- Resume al usuario qué entró, qué quedó fuera y dónde está el PDF. No hagas commit salvo que lo pida.

## Aspecto (referencia)

No lo cambies sin que el usuario lo pida; está en `scripts/generate-novedades-pdf.mjs`.

- A4 vertical, márgenes 40/40/40/56, fuente Roboto.
- Cabecera con el logo `public/company-logo.png` (150 pt) y «Gestión interna avanzada» a la derecha; regla gris con tramo dorado de 70 pt.
- Colores: tinta `#1f1f1f`, texto atenuado `#6a6a6a`, marca `#876129`, acento `#ab7c38`, fondo de tarjeta `#fcfbf9`.
- Portada: eyebrow en mayúsculas espaciadas, título de 30 pt, introducción de 11 pt y mes y año.
- Secciones: cuadro dorado de 32 pt con icono blanco, título de 16 pt y subtítulo de 9,5 pt.
- Tarjetas en dos columnas, con borde izquierdo dorado, icono Lucide, título de 10,5 pt y texto de 9 pt.
- Pie en todas las páginas con regla fina, nombre y «página / total».

## Errores frecuentes

- **Repetir lo ya informado:** vuelve al paso 1 y compara con el registro.
- **Acumular en vez de sustituir:** el contenido anterior se recupera de git (`git show <commit>:scripts/novedades/contenido.mjs`), no se conserva en el archivo.
- **Icono desconocido:** busca otro nombre en Lucide; el script lo avisa.
- **Sección huérfana al final de una página:** `pageBreak: true`.
