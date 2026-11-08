import type {
  Alignment,
  Content,
  CustomTableLayout,
  TableCell,
  TDocumentDefinitions
} from 'pdfmake/interfaces'
import { buildBudgetFileName, type BudgetDocument, type BudgetDocumentLine } from '../../domain'
import {
  BUDGET_PDF_BORDER_COLOR,
  BUDGET_PDF_HEADER_FILL,
  BUDGET_PDF_LOGO_WIDTH,
  BUDGET_PDF_MUTED_COLOR,
  BUDGET_PDF_PRIMARY_COLOR
} from './budgetPdfTheme'
import { formatCurrency } from '~/modules/shared/utils/currency'
import { formatInputDate } from '~/modules/shared/utils/date'

type BudgetPdfColumn =
  | 'product'
  | 'quantity'
  | 'price'
  | 'erpDiscount'
  | 'discountPercent'
  | 'discountAmount'
  | 'subtotal'

type BudgetPdfSummaryRow = 'linesSubtotal' | 'generalDiscount' | 'taxableBase' | 'total'

export type BudgetPdfTexts = {
  number: string
  client: string
  commercial: string
  date: string
  validUntil: string
  attention: string
  columns: Record<BudgetPdfColumn, string>
  summary: Record<BudgetPdfSummaryRow, string> & {
    // Fila de IVA de un tipo: recibe el % y la base ya formateada
    vat: (rate: number, base: string) => string
  }
}

const formatNumber = (value: number) =>
  new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(value)

const LINES_TABLE_LAYOUT: CustomTableLayout = {
  hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0 : 0.5),
  vLineWidth: () => 0,
  hLineColor: () => BUDGET_PDF_BORDER_COLOR,
  fillColor: (rowIndex) => (rowIndex === 0 ? BUDGET_PDF_HEADER_FILL : null),
  paddingTop: () => 5,
  paddingBottom: () => 5
}

const buildInfoRows = (document: BudgetDocument, texts: BudgetPdfTexts): TableCell[][] => {
  const rows: [string, string | null][] = [
    [texts.number, document.number],
    [texts.client, document.clientName],
    [texts.commercial, document.commercialName],
    [texts.date, formatInputDate(document.date)],
    [texts.validUntil, formatInputDate(document.validUntil)],
    [texts.attention, document.attention]
  ]

  return rows
    .filter((row): row is [string, string] => row[1] !== null)
    .map(([label, value]) => [
      { text: label, color: BUDGET_PDF_MUTED_COLOR },
      { text: value, bold: true }
    ])
}

const buildLineRow = (line: BudgetDocumentLine): TableCell[] => [
  { text: line.description },
  { text: String(line.quantity), alignment: 'right' },
  { text: formatCurrency(line.price), alignment: 'right' },
  { text: formatNumber(line.erpDiscountPercent), alignment: 'right' },
  { text: formatNumber(line.discountPercent), alignment: 'right' },
  { text: formatCurrency(line.discountAmount), alignment: 'right' },
  { text: formatCurrency(line.subtotal), alignment: 'right' }
]

const buildLinesTable = (document: BudgetDocument, texts: BudgetPdfTexts): Content => {
  const { columns } = texts
  const headerCell = (text: string, alignment: Alignment = 'left'): TableCell => ({
    text,
    alignment,
    bold: true,
    fontSize: 8,
    color: BUDGET_PDF_MUTED_COLOR
  })
  const header: TableCell[] = [
    headerCell(columns.product),
    headerCell(columns.quantity, 'right'),
    headerCell(columns.price, 'right'),
    headerCell(columns.erpDiscount, 'right'),
    headerCell(columns.discountPercent, 'right'),
    headerCell(columns.discountAmount, 'right'),
    headerCell(columns.subtotal, 'right')
  ]

  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ['*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
      body: [header, ...document.lines.map(buildLineRow)]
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
        width: 200,
        table: { widths: ['*', 'auto'], body },
        layout: {
          hLineWidth: (i, node) => (i === node.table.body.length - 1 ? 0.5 : 0),
          vLineWidth: () => 0,
          hLineColor: () => BUDGET_PDF_BORDER_COLOR
        }
      }
    ],
    margin: [0, 16, 0, 0]
  }
}

// Función pura: no llama a i18n ni a Nuxt; recibe los textos ya traducidos.
export const buildBudgetPdfDefinition = (
  document: BudgetDocument,
  logoDataUrl: string,
  texts: BudgetPdfTexts
): TDocumentDefinitions => {
  return {
    // Título que muestra el visor de PDF del navegador (si no, enseña el id del blob).
    info: { title: buildBudgetFileName(document).replace(/\.pdf$/, '') },
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [40, 40, 40, 40],
    defaultStyle: { fontSize: 9 },
    content: [
      { image: logoDataUrl, width: BUDGET_PDF_LOGO_WIDTH, margin: [0, 0, 0, 24] },
      {
        table: { widths: ['auto', '*'], body: buildInfoRows(document, texts) },
        layout: 'noBorders',
        margin: [0, 0, 0, 20]
      },
      buildLinesTable(document, texts),
      buildSummary(document, texts)
    ]
  }
}
