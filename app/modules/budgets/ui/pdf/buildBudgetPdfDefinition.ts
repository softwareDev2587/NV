import type {
  Alignment,
  Content,
  CustomTableLayout,
  TableCell,
  TDocumentDefinitions
} from 'pdfmake/interfaces'
import {
  buildBudgetFileName,
  type BudgetDocument,
  type BudgetDocumentLine,
  type BudgetPriceUnit
} from '../../domain'
import {
  BUDGET_PDF_AENOR_WIDTH,
  BUDGET_PDF_BORDER_COLOR,
  BUDGET_PDF_CARD_FILL,
  BUDGET_PDF_CONTENT_WIDTH,
  BUDGET_PDF_HEADER_FILL,
  BUDGET_PDF_LEGAL_COLOR,
  BUDGET_PDF_LOGO_WIDTH,
  BUDGET_PDF_MUTED_COLOR,
  BUDGET_PDF_PAGE_MARGINS,
  BUDGET_PDF_PRIMARY_COLOR
} from './budgetPdfTheme'
import { BUDGET_PDF_COMPANY, BUDGET_PDF_LEGAL_TEXT } from './budgetPdfCompany'
import { formatCurrency } from '~/modules/shared/utils/currency'
import { formatNumber, formatNumberUpTo } from '~/modules/shared/utils/number'
import { formatInputDate } from '~/modules/shared/utils/date'

type BudgetPdfColumn =
  | 'reference'
  | 'product'
  | 'saleMode'
  | 'boxes'
  | 'units'
  | 'kilos'
  | 'price'
  | 'vat'
  | 'discountPercent'
  | 'discountAmount'
  | 'amount'

type BudgetPdfSummaryRow = 'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'total'

export type BudgetPdfImages = {
  logo: string
  aenor14001: string
  aenor9001: string
}

export type BudgetPdfTexts = {
  title: string
  number: string
  client: string
  clientCode: string
  clientNif: string
  clientBusinessName: string
  commercial: string
  date: string
  validUntil: string
  attention: string
  page: (current: number, total: number) => string
  // «Promoción PROMOCIONES VENTAS POR CAJA»: bajo la descripción de una línea con promoción aplicada
  promotion: (name: string) => string
  currency: string
  validityNote: string
  priceUnits: Record<BudgetPriceUnit, string>
  columns: Record<BudgetPdfColumn, string>
  summary: Record<BudgetPdfSummaryRow, string> & {
    // Fila de IVA de un tipo: recibe el % y la base ya formateada
    vat: (rate: number, base: string) => string
  }
}

const formatOptionalPercent = (value: number): string =>
  value > 0 ? `${formatNumberUpTo(value, 2)}%` : ''

// Un poco más de aire entre las líneas de los datos de empresa y del cliente.
const HEADER_LINE_HEIGHT = 1.2

const LINES_TABLE_LAYOUT: CustomTableLayout = {
  hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0 : 0.5),
  vLineWidth: () => 0,
  hLineColor: () => BUDGET_PDF_BORDER_COLOR,
  fillColor: (rowIndex) => (rowIndex === 0 ? BUDGET_PDF_HEADER_FILL : null),
  paddingTop: () => 4,
  paddingBottom: () => 4
}

const CARD_LAYOUT: CustomTableLayout = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => BUDGET_PDF_BORDER_COLOR,
  vLineColor: () => BUDGET_PDF_BORDER_COLOR,
  fillColor: () => BUDGET_PDF_CARD_FILL,
  paddingLeft: () => 0,
  paddingRight: () => 0,
  paddingTop: () => 0,
  paddingBottom: () => 0
}

const buildClientCard = (document: BudgetDocument, texts: BudgetPdfTexts): Content => {
  const client = document.client
  const clientName = client?.name ?? document.clientName
  const rows: Content[] = [
    {
      text: texts.client.toUpperCase(),
      fontSize: 7,
      color: BUDGET_PDF_MUTED_COLOR,
      characterSpacing: 0.5
    },
    {
      text: clientName,
      fontSize: 10,
      bold: true,
      margin: [0, 2, 0, 4],
      lineHeight: HEADER_LINE_HEIGHT
    }
  ]

  if (client?.businessName && client.businessName !== clientName) {
    rows.push({
      text: `${texts.clientBusinessName}: ${client.businessName}`,
      fontSize: 8,
      color: BUDGET_PDF_MUTED_COLOR,
      lineHeight: HEADER_LINE_HEIGHT
    })
  }
  if (client?.idClient) {
    rows.push({
      text: `${texts.clientCode}: ${formatNumber(client.idClient, 0)}`,
      fontSize: 8,
      lineHeight: HEADER_LINE_HEIGHT
    })
  }
  if (client?.cif) {
    rows.push({
      text: `${texts.clientNif}: ${client.cif}`,
      fontSize: 8,
      lineHeight: HEADER_LINE_HEIGHT
    })
  }
  if (client?.address) {
    rows.push({
      text: client.address,
      fontSize: 8,
      margin: [0, 2, 0, 0],
      lineHeight: HEADER_LINE_HEIGHT
    })
  }
  const cityLine = [client?.postalCode, client?.townName].filter(Boolean).join(' ')
  if (cityLine) rows.push({ text: cityLine, fontSize: 8, lineHeight: HEADER_LINE_HEIGHT })
  if (client?.provinceName) {
    rows.push({ text: client.provinceName, fontSize: 8, lineHeight: HEADER_LINE_HEIGHT })
  }
  if (document.attention) {
    rows.push({
      text: `${texts.attention}: ${document.attention}`,
      fontSize: 8,
      margin: [0, 4, 0, 0],
      lineHeight: HEADER_LINE_HEIGHT
    })
  }
  if (document.commercialName) {
    rows.push({
      text: `${texts.commercial}: ${document.commercialName}`,
      fontSize: 8,
      lineHeight: HEADER_LINE_HEIGHT
    })
  }

  return {
    table: {
      widths: ['*'],
      body: [[{ stack: rows, margin: [10, 8, 10, 8] }]]
    },
    layout: CARD_LAYOUT
  }
}

const buildHeader = (
  document: BudgetDocument,
  images: BudgetPdfImages,
  texts: BudgetPdfTexts
): Content[] => {
  const logoRow: Content = {
    columns: [
      { image: images.logo, width: BUDGET_PDF_LOGO_WIDTH },
      { width: '*', text: '' },
      { image: images.aenor14001, width: BUDGET_PDF_AENOR_WIDTH, margin: [0, 0, 8, 0] },
      { image: images.aenor9001, width: BUDGET_PDF_AENOR_WIDTH }
    ]
  }

  const details: Content[] = [
    { text: texts.title, fontSize: 16, bold: true, color: BUDGET_PDF_PRIMARY_COLOR },
    {
      text: BUDGET_PDF_COMPANY.name,
      fontSize: 9,
      bold: true,
      margin: [0, 6, 0, 2],
      lineHeight: HEADER_LINE_HEIGHT
    },
    {
      text: `${BUDGET_PDF_COMPANY.phone}   ${BUDGET_PDF_COMPANY.fax}`,
      fontSize: 8,
      color: BUDGET_PDF_MUTED_COLOR,
      lineHeight: HEADER_LINE_HEIGHT
    },
    {
      text: BUDGET_PDF_COMPANY.address,
      fontSize: 8,
      color: BUDGET_PDF_MUTED_COLOR,
      lineHeight: HEADER_LINE_HEIGHT
    },
    {
      text: BUDGET_PDF_COMPANY.city,
      fontSize: 8,
      color: BUDGET_PDF_MUTED_COLOR,
      lineHeight: HEADER_LINE_HEIGHT
    },
    {
      text: BUDGET_PDF_COMPANY.nif,
      fontSize: 8,
      color: BUDGET_PDF_MUTED_COLOR,
      lineHeight: HEADER_LINE_HEIGHT
    },
    {
      margin: [0, 10, 0, 0],
      stack: [
        {
          text: [{ text: `${texts.number}: `, bold: true }, { text: document.number }],
          fontSize: 9
        },
        {
          text: [{ text: `${texts.date}: `, bold: true }, { text: formatInputDate(document.date) }],
          fontSize: 8
        },
        {
          text: [
            { text: `${texts.validUntil}: `, bold: true },
            { text: formatInputDate(document.validUntil) }
          ],
          fontSize: 8
        }
      ]
    }
  ]

  return [
    logoRow,
    {
      columns: [
        { width: '*', stack: details },
        { width: 270, stack: [buildClientCard(document, texts)] }
      ],
      columnGap: 24,
      margin: [0, 8, 0, 0]
    },
    {
      canvas: [
        {
          type: 'line',
          x1: 0,
          y1: 0,
          x2: BUDGET_PDF_CONTENT_WIDTH,
          y2: 0,
          lineWidth: 0.5,
          lineColor: BUDGET_PDF_BORDER_COLOR
        }
      ],
      margin: [0, 10, 0, 8]
    }
  ]
}

const buildLineRow = (line: BudgetDocumentLine, texts: BudgetPdfTexts): TableCell[] => {
  const cell = (text: string, alignment: Alignment = 'left'): TableCell => ({
    text,
    alignment,
    fontSize: 7.5
  })

  return [
    cell(line.reference),
    line.promotionName
      ? {
          stack: [
            { text: line.description },
            {
              text: texts.promotion(line.promotionName),
              fontSize: 6.5,
              color: BUDGET_PDF_MUTED_COLOR
            }
          ],
          fontSize: 7.5
        }
      : cell(line.description),
    cell(line.saleMode, 'center'),
    cell(formatNumber(line.boxes, 2), 'right'),
    cell(formatNumberUpTo(line.units, 3), 'right'),
    cell(formatNumber(line.kilos, 3), 'right'),
    cell(`${formatNumber(line.price, 2)} ${texts.priceUnits[line.priceUnit]}`, 'right'),
    cell(`${line.vatRate}%`, 'right'),
    cell(formatOptionalPercent(line.discountPercent), 'right'),
    cell(formatCurrency(line.discountAmount), 'right'),
    cell(formatCurrency(line.subtotal), 'right')
  ]
}

const buildLinesTable = (document: BudgetDocument, texts: BudgetPdfTexts): Content => {
  const { columns } = texts
  const headerCell = (text: string, alignment: Alignment = 'left'): TableCell => ({
    text,
    alignment,
    bold: true,
    fontSize: 7,
    color: BUDGET_PDF_MUTED_COLOR
  })
  const header: TableCell[] = [
    headerCell(columns.reference),
    headerCell(columns.product),
    headerCell(columns.saleMode, 'center'),
    headerCell(columns.boxes, 'right'),
    headerCell(columns.units, 'right'),
    headerCell(columns.kilos, 'right'),
    headerCell(columns.price, 'right'),
    headerCell(columns.vat, 'right'),
    headerCell(columns.discountPercent, 'right'),
    headerCell(columns.discountAmount, 'right'),
    headerCell(columns.amount, 'right')
  ]

  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
      body: [header, ...document.lines.map((line) => buildLineRow(line, texts))]
    },
    layout: LINES_TABLE_LAYOUT
  }
}

const buildSummary = (document: BudgetDocument, texts: BudgetPdfTexts): Content => {
  const { summary } = document
  const rows: [string, number][] = [[texts.summary.linesSubtotal, summary.linesSubtotal]]
  if (summary.generalDiscount > 0) {
    rows.push([texts.summary.generalDiscount, -summary.generalDiscount])
  }
  rows.push([texts.summary.taxableBase, summary.taxableBase])
  summary.vatBreakdown.forEach((row) =>
    rows.push([texts.summary.vat(row.vatRate, formatCurrency(row.taxableBase)), row.vat])
  )

  const body: TableCell[][] = rows.map(([label, value]) => [
    { text: label, color: BUDGET_PDF_MUTED_COLOR },
    { text: formatCurrency(value), alignment: 'right' }
  ])
  body.push([
    { text: texts.summary.total, bold: true, fontSize: 12, color: BUDGET_PDF_PRIMARY_COLOR },
    {
      text: formatCurrency(summary.total),
      bold: true,
      fontSize: 12,
      color: BUDGET_PDF_PRIMARY_COLOR,
      alignment: 'right'
    }
  ])

  return {
    columns: [
      { width: '*', text: '' },
      {
        width: 260,
        stack: [
          {
            table: { widths: ['*', 'auto'], body },
            layout: {
              hLineWidth: (i, node) => (i === node.table.body.length - 1 ? 0.5 : 0),
              vLineWidth: () => 0,
              hLineColor: () => BUDGET_PDF_BORDER_COLOR
            }
          },
          {
            text: texts.validityNote,
            fontSize: 7,
            color: BUDGET_PDF_MUTED_COLOR,
            alignment: 'right',
            margin: [0, 6, 0, 0]
          }
        ]
      }
    ],
    margin: [0, 12, 0, 0]
  }
}

const buildFooter = (currentPage: number, pageCount: number, texts: BudgetPdfTexts): Content => ({
  stack: [
    {
      canvas: [
        {
          type: 'line',
          x1: 0,
          y1: 0,
          x2: BUDGET_PDF_CONTENT_WIDTH,
          y2: 0,
          lineWidth: 0.5,
          lineColor: BUDGET_PDF_BORDER_COLOR
        }
      ]
    },
    {
      columns: [
        { text: texts.page(currentPage, pageCount), fontSize: 6, color: BUDGET_PDF_MUTED_COLOR },
        {
          text: texts.currency,
          fontSize: 6,
          color: BUDGET_PDF_MUTED_COLOR,
          alignment: 'right'
        }
      ],
      margin: [0, 3, 0, 2]
    },
    {
      text: BUDGET_PDF_LEGAL_TEXT,
      fontSize: 6.5,
      lineHeight: 1.15,
      color: BUDGET_PDF_LEGAL_COLOR
    }
  ],
  margin: [32, 0, 32, 0]
})

// Función pura: no llama a i18n ni a Nuxt; recibe los textos ya traducidos y las imágenes.
export const buildBudgetPdfDefinition = (
  document: BudgetDocument,
  images: BudgetPdfImages,
  texts: BudgetPdfTexts
): TDocumentDefinitions => {
  return {
    // Título que muestra el visor de PDF del navegador (si no, enseña el id del blob).
    info: { title: buildBudgetFileName(document).replace(/\.pdf$/, '') },
    pageSize: 'A4',
    pageOrientation: 'landscape',
    pageMargins: BUDGET_PDF_PAGE_MARGINS,
    defaultStyle: { fontSize: 8 },
    // Las páginas 2+ llevan una línea compacta; la cabecera completa va en el contenido.
    header: (currentPage) =>
      currentPage === 1
        ? undefined
        : {
            text: `${texts.title} · ${texts.number}: ${document.number} · ${document.clientName}`,
            fontSize: 7,
            color: BUDGET_PDF_MUTED_COLOR,
            margin: [32, 14, 32, 0]
          },
    footer: (currentPage, pageCount) => buildFooter(currentPage, pageCount, texts),
    content: [
      ...buildHeader(document, images, texts),
      buildLinesTable(document, texts),
      buildSummary(document, texts)
    ]
  }
}
