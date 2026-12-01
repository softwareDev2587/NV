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
    text: 'Ref., Descripción, M, Cajas, Unids, Kilos, Precio, IVA %, Dto %, Dto € e Importe. La cabecera se repite en cada página.'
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

const contextoCliente = [
  {
    icon: 'clipboard-list',
    title: 'Cuestionario opcional',
    text: 'Tras las fotos aparece un paso nuevo, «Contexto del cliente», con seis preguntas. Todas son opcionales: se puede analizar la carta sin responder ninguna.'
  },
  {
    icon: 'circle-help',
    title: 'Seis preguntas de la visita',
    text: 'Cómo elabora, qué quiere mejorar, volumen y servicio, almacenamiento y equipos, el producto que quiere cambiar y si prefiere fresco o congelado.'
  },
  {
    icon: 'target',
    title: 'Recomendaciones más afinadas',
    text: 'Las respuestas orientan la elección de familias y productos. Si importa el coste por ración, el análisis también tiene en cuenta la tarifa de los productos.'
  },
  {
    icon: 'repeat-2',
    title: 'Alternativas a un producto',
    text: 'Si el cliente quiere cambiar un producto, aparece el bloque «Alternativas para…» con hasta 5 propuestas y el motivo de cada una, desmarcadas para elegir.'
  },
  {
    icon: 'file-text',
    title: 'Contexto a la vista',
    text: 'En el análisis de la carta se resume el contexto usado y el enlace «Editar contexto» permite volver al cuestionario para ajustar las respuestas y repetir.'
  },
  {
    icon: 'history',
    title: 'Respuestas conservadas',
    text: 'Las respuestas se mantienen al volver a las fotos, cancelar o reintentar, y se borran al empezar una carta nueva o salir de la página.'
  }
]

const preciosPromociones = [
  {
    icon: 'badge-percent',
    title: 'Precio especial del cliente',
    text: 'Si el cliente tiene un precio pactado, la línea lo propone automáticamente y lo indica con la etiqueta «Precio especial», sin selector de promoción.'
  },
  {
    icon: 'info',
    title: 'De dónde sale el precio',
    text: 'Al pasar el ratón por «Precio especial» se ve el desglose: tarifa menos descuento, o precio pactado con sus descuentos, hasta llegar al precio final.'
  },
  {
    icon: 'gift',
    title: 'Promociones por cantidad',
    text: 'Los productos con promoción vigente permiten elegirla en la propia línea. El precio baja al alcanzar el tramo de cajas o unidades de la promoción.'
  },
  {
    icon: 'calculator',
    title: 'Precio que sigue la cantidad',
    text: 'Mientras no se edite a mano, el precio se recalcula al cambiar la cantidad, el modo de venta o la promoción. Si se teclea otro precio, queda como libre.'
  },
  {
    icon: 'shield-check',
    title: 'Mínimo según el precio aplicado',
    text: 'El precio mínimo protegido acompaña al precio especial o al de la promoción, de modo que una promoción válida no se marca como bajo mínimo.'
  },
  {
    icon: 'tags',
    title: 'Origen del precio en la línea',
    text: 'Una etiqueta indica si el precio es de tarifa (T), de promoción (P), especial (E) o libre, para ver de un vistazo qué se está ofreciendo.'
  },
  {
    icon: 'user-round-cog',
    title: 'Cambio de cliente con aviso',
    text: 'Si se cambia el cliente con líneas ya añadidas, un aviso pide confirmar: al aceptar se vacían las líneas y se cargan los precios del nuevo cliente.'
  },
  {
    icon: 'ticket-percent',
    title: 'Promoción en el PDF',
    text: 'Bajo la descripción de cada línea con promoción, el PDF indica «Promoción» y su código, para que el cliente vea qué condición se le ha aplicado.'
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
  },
  {
    icon: 'circle-fading-plus',
    title: 'Insignia «Novedad»',
    text: 'Los productos nuevos del catálogo se distinguen con una insignia «Novedad» en el listado.'
  },
  {
    icon: 'arrow-up-to-line',
    title: '«Ref. alta» en los precios',
    text: 'En el desglose de precios, la etiqueta «Máx» pasa a llamarse «Ref. alta», que describe mejor ese dato.'
  },
  {
    icon: 'circle-minus',
    title: 'Sin Dto ERP %',
    text: 'El descuento «Dto ERP %» desaparece del formulario y del PDF porque el ERP no lo aplica. El subtotal usa solo el descuento en % y en euros.'
  }
]

export const PORTADA = {
  eyebrow: 'Novedades desde el último informe',
  title: 'Novedades y mejoras',
  intro:
    'Lo nuevo desde el último informe: el recomendador de productos a partir de la carta, con su cuestionario de contexto y alternativas; los presupuestos con modos de venta, precios especiales y promociones, y el PDF renovado.'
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
    icon: 'clipboard-list',
    title: 'Recomendador: contexto del cliente',
    subtitle: 'Un cuestionario breve para recomendar mejor y proponer alternativas.',
    cards: contextoCliente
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
    icon: 'badge-percent',
    title: 'Presupuestos: precios y promociones',
    subtitle: 'El precio de cada línea tiene en cuenta al cliente, la cantidad y las promociones.',
    cards: preciosPromociones
  },
  {
    pageBreak: true,
    icon: 'palette',
    title: 'Mejoras y ajustes',
    subtitle: 'Detalles que hacen la aplicación más clara y cómoda en el día a día.',
    cards: mejoras
  }
]
