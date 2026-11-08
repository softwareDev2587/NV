// Genera el informe «Novedades y mejoras» para el cliente con pdfmake.
// Uso: node scripts/generate-novedades-pdf.mjs <ruta-de-salida.pdf>
// Para actualizarlo, edita el contenido (presupuestos, mejoras, etc.) y vuelve a ejecutarlo.
import { createRequire } from 'node:module'
import path from 'node:path'

const PROJECT = path.resolve(import.meta.dirname, '..')
const OUT = process.argv[2]
if (!OUT) {
  console.error('Uso: node scripts/generate-novedades-pdf.mjs <ruta-de-salida.pdf>')
  process.exit(1)
}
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

// ───────────────────────────── Contenido ─────────────────────────────

const presupuestos = [
  {
    icon: 'square-pen',
    title: 'Generar presupuesto',
    text: 'Nueva pantalla con cliente, comercial, fecha de validez automática a 7 días y persona de contacto. Cliente y comercial son obligatorios.'
  },
  {
    icon: 'layers',
    title: 'Catálogo por familias',
    text: 'Buscador, filtro por familia de producto y promociones primero. Carga más productos al hacer scroll.'
  },
  {
    icon: 'calculator',
    title: 'Líneas y descuentos',
    text: 'Cantidad, precio y descuentos por línea, más un descuento general. El resumen calcula base imponible, IVA y total.'
  },
  {
    icon: 'tag',
    title: 'Elige el precio en un clic',
    text: 'En cada línea: Tarifa, Máximo, Mínimo o el precio más aceptado.'
  },
  {
    icon: 'shield-check',
    title: 'Precio mínimo protegido',
    text: 'Ninguna línea baja del mínimo, ni con descuentos. Las líneas con error se marcan en rojo y se avisa antes de exportar.'
  },
  {
    icon: 'file-down',
    title: 'Ver, PDF y Email',
    text: 'Vista previa del PDF, descarga y correo preparado con el asunto y el resumen del presupuesto.'
  },
  {
    icon: 'list-checks',
    title: 'Listado de presupuestos',
    text: 'Búsqueda por número o cliente, filtro por estado (En vigor o Caducado) y paginación. Al pulsar uno se abre su PDF.'
  },
  {
    icon: 'package',
    title: 'Familia en productos',
    text: 'La tabla de productos muestra la familia a la que pertenece cada artículo.'
  }
]

const presupuestosNuevos = [
  {
    icon: 'save',
    title: 'Guardar presupuestos',
    text: 'El botón Guardar registra el presupuesto y le asigna su número. Después, el formulario queda en solo lectura y se puede empezar uno nuevo.'
  },
  {
    icon: 'database',
    title: 'Datos reales de la empresa',
    text: 'Catálogo, familias, listado y presupuestos se leen directamente del sistema. Ya no se usan datos de prueba.'
  },
  {
    icon: 'percent',
    title: 'IVA por producto',
    text: 'Cada línea lleva el tipo de IVA de su producto. El resumen, la vista previa y el PDF desglosan base y cuota por tipo.'
  },
  {
    icon: 'badge-check',
    title: 'Importes exactos al céntimo',
    text: 'Descuentos e IVA se calculan igual que en el sistema, con redondeo a céntimos y el descuento general repartido sin descuadres.'
  },
  {
    icon: 'calendar-check',
    title: 'Estados En vigor y Caducado',
    text: 'El listado muestra si cada presupuesto está en vigor o caducado, y se puede filtrar por ese estado.'
  },
  {
    icon: 'triangle-alert',
    title: 'Avisos que explican el bloqueo',
    text: 'Si no se puede guardar o exportar, un aviso destacado sobre los botones dice por qué: «Añade productos al presupuesto para poder exportarlo o guardarlo».'
  },
  {
    icon: 'loader',
    title: 'Vista previa con indicador',
    text: 'Al abrir un presupuesto del listado se ve que el PDF se está generando y no se puede pulsar otro mientras tanto.'
  },
  {
    icon: 'filter-x',
    title: 'Limpiar filtros del catálogo',
    text: 'Botón con el número de filtros aplicados para dejar el catálogo como al empezar. Se desactiva si no hay ninguno.'
  }
]

const usuarios = [
  {
    icon: 'user-pen',
    title: 'Editar usuarios',
    text: 'El lápiz de cada fila abre la ficha del usuario para cambiar nombre, teléfono, rol, estado y foto.'
  },
  {
    icon: 'house',
    title: 'Inicio directo',
    text: 'Al entrar, la aplicación abre la primera pantalla disponible para tu perfil (Clientes o Prospección) en lugar de una portada vacía.'
  }
]

const reclamaciones = [
  {
    icon: 'search',
    title: 'Albarán por serie y número',
    text: 'Dos campos claros, con una ayuda desplegable que explica dónde encontrarlos. La serie se escribe sola en mayúsculas.'
  },
  {
    icon: 'list-checks',
    title: 'Unidades afectadas',
    text: 'El cliente indica cuántas unidades tienen el problema, incluso con decimales, con el máximo a la vista.'
  },
  {
    icon: 'camera',
    title: 'Fotos desde el móvil',
    text: 'Admite JPG, PNG, WEBP y HEIC (el formato del iPhone), con límites claros por producto y por reclamación.'
  },
  {
    icon: 'message-circle',
    title: 'Descripción con contador',
    text: 'Hasta 2.000 caracteres, con el recuento visible mientras se escribe.'
  },
  {
    icon: 'shield-check',
    title: 'Sin reclamaciones duplicadas',
    text: 'Si falla la conexión y el cliente reintenta, la reclamación no se registra dos veces.'
  },
  {
    icon: 'sparkles',
    title: 'Errores claros',
    text: 'Cada fallo se marca en el producto y el campo exactos, con mensajes en español.'
  }
]

const incidencias = [
  {
    icon: 'message-circle',
    title: 'Comentarios internos',
    text: 'Los administradores dejan anotaciones en cada incidencia y pueden editar o borrar las suyas. El resto del equipo las consulta.'
  },
  {
    icon: 'users',
    title: 'Datos de cliente completos',
    text: 'Varios emails con un enlace cada uno, datos ausentes mostrados con «-» y el albarán como serie / número.'
  },
  {
    icon: 'camera',
    title: 'Fotos siempre accesibles',
    text: 'Si una foto no se puede ver en el navegador, se ofrece un enlace para descargarla.'
  },
  {
    icon: 'sparkles',
    title: 'Mensajes comprensibles',
    text: 'Los avisos de error se muestran en español, sin códigos técnicos.'
  }
]

const mejoras = [
  {
    icon: 'log-in',
    title: 'Login rediseñado',
    text: 'Panel de marca con el lema «Gestión interna avanzada», formulario más limpio y botón a ancho completo. En móvil, el logo va sobre el formulario.'
  },
  {
    icon: 'contrast',
    title: 'Mejor contraste del color',
    text: 'El color corporativo en modo claro es algo más profundo para que el texto blanco se lea sin esfuerzo.'
  },
  {
    icon: 'mouse-pointer-click',
    title: 'Botones y modales más cómodos',
    text: 'Los botones principales son más grandes y llevan icono. Los modales de usuarios son más amplios.'
  },
  {
    icon: 'clipboard-list',
    title: 'Incidencias más fáciles de priorizar',
    text: 'Tabla compacta con los datos del cliente agrupados, número de incidencia como enlace, filtro «Solo pendientes» y pendientes resaltadas.'
  },
  {
    icon: 'file-text',
    title: 'Presupuestos más despejados',
    text: 'Cabecera en una sola línea en pantallas grandes, nombres de producto completos, catálogo más ancho y un estado vacío que explica cómo empezar.'
  },
  {
    icon: 'sun-moon',
    title: 'Tema claro y oscuro unificado',
    text: 'El mismo selector en toda la aplicación, incluido el formulario público de reclamaciones.'
  },
  {
    icon: 'users',
    title: 'Usuarios más legibles',
    text: 'Indicadores con iconos y colores distintos y acciones de la tabla accesibles.'
  },
  {
    icon: 'accessibility',
    title: 'Accesibilidad y menú',
    text: 'Icono propio para Presupuestos y animaciones que respetan la opción de movimiento reducido del sistema.'
  },
  {
    icon: 'table',
    title: 'Pie de tabla más claro',
    text: 'Todas las tablas muestran el tramo y el total de registros bien visibles, con paginador, registros por página (10, 25, 50 o 100) e «Ir a página».'
  },
  {
    icon: 'filter-x',
    title: 'Filtros más fáciles de limpiar',
    text: 'Botón «Limpiar filtros» con icono y contador de filtros aplicados, desactivado si no hay ninguno. La lupa solo aparece en el primer filtro.'
  },
  {
    icon: 'tags',
    title: 'Etiquetas coherentes',
    text: 'El tipo de negocio de la tabla de clientes usa el mismo estilo de etiqueta que los estados del resto de tablas.'
  }
]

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
    eyebrow('Resumen para el cliente', [0, 21, 0, 4]),
    { text: 'Novedades y mejoras', fontSize: 30, bold: true, color: COLORS.ink },
    {
      margin: [0, 6, 0, 0],
      columns: [
        {
          width: 450,
          text: 'Resumen de las novedades de la aplicación y de las mejoras de diseño que la hacen más clara y cómoda.',
          fontSize: 11,
          color: COLORS.muted,
          lineHeight: 1.25
        }
      ]
    },
    { text: 'Noviembre de 2026', fontSize: 9, color: COLORS.muted, margin: [0, 10, 0, 0] },
    eyebrow('Nuevas funcionalidades', [0, 22, 0, 18]),

    sectionHeader(
      'file-text',
      'Presupuestos',
      'Crear, calcular, exportar y consultar presupuestos desde la aplicación.',
      { first: true }
    ),
    ...cards(presupuestos),

    {
      ...sectionHeader(
        'file-text',
        'Presupuestos: guardado y datos reales',
        'Novedades de esta versión: el presupuesto se guarda y todo se lee del sistema.',
        { first: true }
      ),
      pageBreak: 'before'
    },
    ...cards(presupuestosNuevos),

    sectionHeader('users', 'Usuarios y acceso', 'Gestión de usuarios y entrada a la aplicación.'),
    ...cards(usuarios),

    {
      ...sectionHeader(
        'message-square',
        'Reclamaciones de clientes',
        'El formulario público al que se llega desde el QR del albarán, más fácil y más seguro.',
        { first: true }
      ),
      pageBreak: 'before'
    },
    ...cards(reclamaciones),

    sectionHeader(
      'clipboard-list',
      'Panel de incidencias',
      'Herramientas para el equipo que gestiona las incidencias.'
    ),
    ...cards(incidencias),

    { ...eyebrow('Mejoras de diseño', [0, 0, 0, 10]), pageBreak: 'before' },
    sectionHeader(
      'palette',
      'Mejoras de diseño',
      'Una aplicación más clara, cómoda y accesible en todas las pantallas.',
      { first: true }
    ),
    ...cards(mejoras)
  ]
}

await pdfmake.createPdf(docDefinition).write(OUT)
console.log('PDF generado:', path.resolve(OUT))
