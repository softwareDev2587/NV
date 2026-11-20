// Contenido del informe de novedades para el cliente.
// Solo lo posterior al informe anterior: consulta docs/informes/registro.md antes de editarlo.
// Cada tarjeta: { icon (nombre de Lucide), title, text }. Una sección sin `pageBreak` sigue a la anterior.

const modosVenta = [
  {
    icon: 'weight',
    title: 'Venta por kilos, cajas o unidades',
    text: 'Cada producto indica cómo se vende. En modo kilos se piden piezas y la aplicación calcula los kilos; en cajas o unidades se pide directamente esa cantidad.'
  },
  {
    icon: 'boxes',
    title: 'Cajas, unidades y kilos calculados',
    text: 'Las columnas Cajas, Unids y Kilos se rellenan solas con los datos de la ficha del producto. No se editan a mano y se actualizan al cambiar la cantidad.'
  },
  {
    icon: 'sliders-horizontal',
    title: 'Selector solo cuando hace falta',
    text: 'Si el producto admite más de un modo de venta aparece un selector. Al cambiarlo se conserva la cantidad y el precio vuelve a la tarifa.'
  },
  {
    icon: 'scale',
    title: 'Precio por kilo o por unidad',
    text: 'El precio se muestra en €/kg o €/ud según el modo, y el mínimo se protege por kilo o por unidad, como hasta ahora.'
  },
  {
    icon: 'receipt-text',
    title: 'Equivalencia a la vista',
    text: 'En modo kilos, junto a la cantidad se ve el aviso «N piezas ≈ X,XXX kg» para comprobar lo que se va a facturar.'
  },
  {
    icon: 'triangle-alert',
    title: 'Errores señalados en la línea',
    text: 'Si falta el modo o no está permitido, la línea se marca en rojo y el aviso explica qué hay que corregir antes de guardar.'
  }
]

const pdfPresupuesto = [
  {
    icon: 'layout-template',
    title: 'PDF horizontal con cabecera de empresa',
    text: 'Nuevo A4 apaisado con el logo, los sellos AENOR ISO 9001 e ISO 14001, el título, los datos de la empresa, el número, la fecha y la validez.'
  },
  {
    icon: 'building-2',
    title: 'Tarjeta de cliente',
    text: 'A la derecha se muestran los datos disponibles del cliente: código, NIF, nombre, razón social, dirección, atención y comercial. Solo aparece lo que existe.'
  },
  {
    icon: 'table-2',
    title: 'Todas las columnas del ERP',
    text: 'Ref., Descripción, M, Cajas, Unids, Kilos, Precio, IVA %, Dto ERP %, Dto %, Dto € e Importe. La cabecera se repite en cada página.'
  },
  {
    icon: 'file-check-2',
    title: 'Pie legal en todas las páginas',
    text: 'Texto de protección de datos al pie, con «Página X de Y» y «Euros», y la nota de validez de 7 días naturales.'
  },
  {
    icon: 'tag',
    title: 'Importes guardados, sin recalcular',
    text: 'El PDF usa las cajas, unidades, kilos, precios y subtotales que devuelve el sistema, así que coincide exactamente con el presupuesto registrado.'
  },
  {
    icon: 'file-down',
    title: 'Vista previa, descarga y correo',
    text: 'El PDF se puede ver antes de guardar y se descarga o se envía igual que hasta ahora, ya con el diseño nuevo.'
  }
]

const recomendador = [
  {
    icon: 'sparkles',
    title: 'De la carta a los productos',
    text: 'El comercial hace fotos de la carta del restaurante o sube su PDF y la inteligencia artificial propone los productos del catálogo que encajan con los platos.'
  },
  {
    icon: 'camera',
    title: 'Fotos o PDF de la carta',
    text: 'Se admiten hasta 6 imágenes entre fotos y páginas de PDF. El PDF se convierte en el navegador y sus páginas se añaden como una foto más.'
  },
  {
    icon: 'scan-line',
    title: 'Espera guiada',
    text: 'Mientras se lee la carta se ven tres pasos con su estado, mensajes que explican lo que ocurre y las páginas escaneándose. A los 25 segundos avisa de que una carta larga puede tardar un minuto.'
  },
  {
    icon: 'ban',
    title: 'Se puede cancelar',
    text: 'El botón Cancelar detiene el análisis y conserva las fotos para reintentarlo. Salir de la página también lo detiene.'
  },
  {
    icon: 'notebook-text',
    title: 'Análisis de la carta',
    text: 'Tipo de cocina, un resumen de dos o tres frases y etiquetas como «Tapas» o «Precio alto», para usar en la conversación con el cliente.'
  },
  {
    icon: 'list-checks',
    title: 'Platos detectados',
    text: 'Los platos se agrupan por secciones y se ven como etiquetas. Los que justifican un producto directo se distinguen con un punto de color.'
  },
  {
    icon: 'wand-sparkles',
    title: 'Directos y sugeridos',
    text: '«Para su carta» reúne los productos directos, ya marcados, y «Recomendados» los complementarios. Cada bloque tiene su contador y «Marcar todos» o «Desmarcar todos».'
  },
  {
    icon: 'shopping-basket',
    title: 'Crear presupuesto',
    text: 'Al pulsar Crear presupuesto, los productos marcados se añaden como líneas al presupuesto nuevo y el comercial sigue desde ahí.'
  }
]

const mejoras = [
  {
    icon: 'panel-left',
    title: 'Menú lateral más fluido',
    text: 'El menú se abre y se cierra con una animación suave y el botón de hamburguesa se convierte en una X. Respeta la opción de movimiento reducido del sistema.'
  },
  {
    icon: 'users',
    title: 'Menú según tu perfil',
    text: 'Clientes deja de aparecer en el menú a los perfiles que no tienen acceso a esa pantalla.'
  },
  {
    icon: 'percent',
    title: 'IVA real en productos',
    text: 'La tabla de productos muestra el tipo de IVA que devuelve el sistema para cada artículo, no un valor fijo.'
  },
  {
    icon: 'tag',
    title: 'Referencia siempre a la vista',
    text: 'La referencia aparece bajo el nombre del producto en el catálogo y en las líneas del presupuesto.'
  },
  {
    icon: 'handshake',
    title: 'Gestión Comercial para administradores',
    text: 'Los administradores pueden entrar también a Gestión Comercial, además de los comerciales.'
  }
]

export const PORTADA = {
  eyebrow: 'Novedades desde el último informe',
  title: 'Novedades y mejoras',
  intro:
    'Lo nuevo desde el último informe: el recomendador de productos a partir de la carta del restaurante, los presupuestos con modos de venta y el PDF renovado, además de varios ajustes.'
}

export const SECCIONES = [
  {
    eyebrow: 'Nuevas funcionalidades',
    icon: 'sparkles',
    title: 'Recomendador de productos',
    subtitle: 'De la carta del restaurante a una propuesta de productos para el presupuesto.',
    cards: recomendador
  },
  {
    pageBreak: true,
    icon: 'weight',
    title: 'Presupuestos: modos de venta',
    subtitle: 'Kilos, cajas o unidades: cada línea se calcula como en el sistema.',
    cards: modosVenta
  },
  {
    icon: 'layout-template',
    title: 'Presupuestos: el PDF renovado',
    subtitle:
      'Un documento con la cabecera de empresa, el cliente y el pie legal en todas las páginas.',
    cards: pdfPresupuesto
  },
  {
    pageBreak: true,
    icon: 'palette',
    title: 'Mejoras y ajustes',
    subtitle: 'Detalles que hacen la aplicación más clara y cómoda en el día a día.',
    cards: mejoras
  }
]
