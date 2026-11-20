// Genera el informe «Novedades y mejoras» para el cliente con pdfmake.
// Uso: node scripts/generate-novedades-pdf.mjs [--fecha AAAA-MM-DD] [--salida <carpeta>]
// Genera <carpeta>/Informe-nyv-<fecha>.pdf (por defecto, hoy y docs/informes).
// El contenido está en scripts/novedades/contenido.mjs. El proceso completo, en la skill informe-novedades.
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const PROJECT = path.resolve(import.meta.dirname, '..')
const { PORTADA, SECCIONES } = await import('./novedades/contenido.mjs')

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? process.argv[i + 1] : undefined
}
const FECHA = arg('fecha') ?? new Date().toLocaleDateString('sv-SE')
if (!/^\d{4}-\d{2}-\d{2}$/.test(FECHA)) {
  console.error('La fecha debe tener el formato AAAA-MM-DD')
  process.exit(1)
}
const OUT = path.resolve(PROJECT, arg('salida') ?? 'docs/informes', `Informe-nyv-${FECHA}.pdf`)
const FECHA_TEXTO = new Date(`${FECHA}T12:00:00`).toLocaleDateString('es-ES', {
  month: 'long',
  year: 'numeric'
})
const require = createRequire(`${PROJECT}/package.json`)
const pdfmake = require('pdfmake')
const lucide = require('@iconify-json/lucide/icons.json')

const FONTS = `${PROJECT}/node_modules/pdfmake/build/fonts/Roboto`
pdfmake.addFonts({
  Roboto: {
    normal: `${FONTS}/Roboto-Regular.ttf`,
    bold: `${FONTS}/Roboto-Medium.ttf`,
    italics: `${FONTS}/Roboto-Italic.ttf`,
    bolditalics: `${FONTS}/Roboto-MediumItalic.ttf`
  }
})

const COLORS = {
  ink: '#1f1f1f',
  muted: '#6a6a6a',
  brand: '#876129', // eyebrows, cuadro de sección e iconos
  accent: '#ab7c38', // regla y borde de tarjeta
  card: '#fcfbf9',
  rule: '#e5e5e5'
}

const iconBody = (name) => {
  const icon = lucide.icons[name] ?? lucide.icons[lucide.aliases?.[name]?.parent]
  if (!icon) throw new Error(`Icono lucide desconocido: ${name}`)
  return icon.body
}

const iconSvg = (name, color, strokeWidth = 2.4) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${iconBody(name)}</svg>`

const sectionIcon = (name) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${COLORS.brand}"/><g transform="translate(8 8) scale(0.6667)" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${iconBody(name)}</g></svg>`

const eyebrow = (text, margin) => ({
  text: text.toUpperCase(),
  fontSize: 8.5,
  bold: true,
  color: COLORS.brand,
  characterSpacing: 2.2,
  margin
})

const sectionHeader = (icon, title, subtitle, { first = false } = {}) => ({
  unbreakable: true,
  margin: [0, first ? 0 : 26, 0, 10],
  columns: [
    { svg: sectionIcon(icon), width: 32 },
    {
      width: '*',
      margin: [10, -1, 0, 0],
      stack: [
        { text: title, fontSize: 16, bold: true, color: COLORS.ink },
        { text: subtitle, fontSize: 9.5, color: COLORS.muted, margin: [0, 1, 0, 0] }
      ]
    }
  ]
})

const cardCells = (card) => {
  const filled = Boolean(card)
  const fill = filled ? COLORS.card : undefined
  return [
    {
      fillColor: fill,
      stack: filled ? [{ svg: iconSvg(card.icon, COLORS.brand), width: 12.5 }] : [{ text: '' }]
    },
    {
      fillColor: fill,
      stack: filled
        ? [
            { text: card.title, fontSize: 10.5, bold: true, color: COLORS.ink },
            {
              text: card.text,
              fontSize: 9,
              color: COLORS.muted,
              lineHeight: 1.25,
              margin: [0, 3, 0, 0]
            }
          ]
        : [{ text: '' }]
    }
  ]
}

const cardRow = (left, right) => ({
  unbreakable: true,
  margin: [0, 0, 0, 8],
  table: {
    // Anchos de contenido: el relleno de cada columna se suma (total 515 pt)
    widths: [12.5, 193, 14, 12.5, 192],
    body: [[...cardCells(left), { text: '' }, ...cardCells(right)]]
  },
  layout: {
    hLineWidth: () => 0,
    vLineWidth: (i) => ((i === 0 && left) || (i === 3 && right) ? 2.5 : 0),
    vLineColor: () => COLORS.accent,
    paddingTop: () => 9.5,
    paddingBottom: () => 9.5,
    paddingLeft: (i) => (i === 0 || i === 3 ? 13.5 : i === 2 ? 0 : 6),
    paddingRight: (i) => (i === 1 || i === 4 ? 12 : i === 0 || i === 3 ? 12 : 0)
  }
})

const cards = (items) => {
  const rows = []
  for (let i = 0; i < items.length; i += 2) rows.push(cardRow(items[i], items[i + 1]))
  return rows
}

// ───────────────────────────── Documento ─────────────────────────────

const docDefinition = {
  info: {
    title: 'Novedades y mejoras - Nicolás y Valero',
    author: 'Nicolás y Valero'
  },
  pageSize: 'A4',
  pageMargins: [40, 40, 40, 56],
  defaultStyle: { font: 'Roboto', fontSize: 9, color: COLORS.ink },
  footer: (currentPage, pageCount) => ({
    margin: [40, 0, 40, 0],
    stack: [
      {
        canvas: [
          { type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.5, lineColor: COLORS.rule }
        ]
      },
      {
        margin: [0, 7, 0, 0],
        columns: [
          { text: 'Nicolás y Valero · Novedades y mejoras', fontSize: 8, color: COLORS.muted },
          {
            text: `${currentPage} / ${pageCount}`,
            fontSize: 8,
            color: COLORS.muted,
            alignment: 'right'
          }
        ]
      }
    ]
  }),
  content: [
    {
      columns: [
        { image: `${PROJECT}/public/company-logo.png`, width: 150 },
        {
          text: 'Gestión interna avanzada',
          fontSize: 9,
          color: COLORS.muted,
          alignment: 'right',
          margin: [0, 14, 0, 0]
        }
      ]
    },
    {
      margin: [0, 12, 0, 0],
      canvas: [
        { type: 'rect', x: 0, y: 0, w: 515, h: 1, color: COLORS.rule },
        { type: 'rect', x: 0, y: 0, w: 70, h: 3, color: COLORS.accent }
      ]
    },
    eyebrow(PORTADA.eyebrow, [0, 21, 0, 4]),
    { text: PORTADA.title, fontSize: 30, bold: true, color: COLORS.ink },
    {
      margin: [0, 6, 0, 0],
      columns: [
        {
          width: 450,
          text: PORTADA.intro,
          fontSize: 11,
          color: COLORS.muted,
          lineHeight: 1.25
        }
      ]
    },
    {
      text: FECHA_TEXTO.charAt(0).toUpperCase() + FECHA_TEXTO.slice(1),
      fontSize: 9,
      color: COLORS.muted,
      margin: [0, 10, 0, 0]
    },
    ...SECCIONES.flatMap((seccion, i) => {
      const header = sectionHeader(seccion.icon, seccion.title, seccion.subtitle, {
        first: i === 0 || Boolean(seccion.pageBreak)
      })
      return [
        ...(seccion.eyebrow ? [eyebrow(seccion.eyebrow, [0, 22, 0, 18])] : []),
        seccion.pageBreak ? { ...header, pageBreak: 'before' } : header,
        ...cards(seccion.cards)
      ]
    })
  ]
}

await mkdir(path.dirname(OUT), { recursive: true })
await pdfmake.createPdf(docDefinition).write(OUT)
console.log('PDF generado:', path.resolve(OUT))
