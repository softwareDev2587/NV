// Datos fijos de la empresa emisora del presupuesto.
export const BUDGET_PDF_COMPANY = {
  name: 'DISTRIBUCIONES GASTRONÓMICAS NICOLAS Y VALERO, SRLU',
  phone: 'Tel.: 968 86 30 34',
  fax: 'Fax: 968 86 54 38',
  address: "Cr. Abanilla, Km 1'6",
  city: '30140 Santomera (Murcia)',
  nif: 'C.I.F.: B06805246'
}

// Texto legal del pie. Va partido en runs para poner en negrita las etiquetas, como en el PDF
// del ERP. Las cadenas no se traducen: es el texto legal de la empresa.
export const BUDGET_PDF_LEGAL_TEXT: { text: string; bold?: boolean }[] = [
  { text: 'PROTECCIÓN DE DATOS: ' },
  { text: 'Responsable del Tratamiento: ', bold: true },
  {
    text: 'DISTRIBUCIONES GASTRONÓMICAS NICOLÁS Y VALERO SRL (N.I.F.: B06805246)\n'
  },
  { text: 'Finalidad del Tratamiento: ', bold: true },
  {
    text: 'Dar correcto cumplimiento al contrato suscrito, realización tareas administrativas, contables o fiscales derivadas del contrato, así como mantenerle informado sobre nuevos servicios y/o productos mientras dure la relación contractual. '
  },
  { text: 'Base de legitimación: ', bold: true },
  {
    text: 'La base legal para el tratamiento de sus datos es la ejecución de contrato de prestación de servicios o suministros de los productos adquiridos. El mantenimiento de los contactos dentro de la entidad podrá ser tratado en base al interés legítimo. El envío de información sobre nuevos servicios y/o productos se basará en el interés legítimo mientras dure la relación contractual '
  },
  { text: 'Procedencia de datos: ', bold: true },
  {
    text: 'los datos han sido facilitados por usted mismo o por su organización. '
  },
  { text: 'Categorías de datos: ', bold: true },
  {
    text: 'Tratamos sus datos fiscales, de identificación, datos económicos, datos de contacto, datos de transacciones de bienes y servicios realizadas. '
  },
  { text: 'Destinatarios de los datos: ', bold: true },
  {
    text: 'Sus datos sólo serán cedidos para el correcto cumplimiento de las obligaciones legales. '
  },
  { text: 'Ejercicio de derechos: ', bold: true },
  {
    text: 'Podrá acceder, corregir, eliminar y portar sus datos personales, así como oponerse y solicitar la limitación de los mismos. Puede ejercitar sus derechos, así como obtener más información en Ctra. de Abanilla, km 1,600, 30140, Santomera, Murcia, o en la dirección de correo electrónico pilar@nicolasyvalero.es. Recuerde que en todo momento podrá presentar una reclamación ante la autoridad de control.'
  }
]
