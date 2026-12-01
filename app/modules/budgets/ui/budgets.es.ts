export default {
  BUDGET_NOT_FOUND: 'El presupuesto no existe',
  BUDGET_INVALID: 'Los datos del presupuesto no son válidos. Revísalos e inténtalo de nuevo',
  BUDGET_CLIENT_NOT_FOUND: 'El cliente seleccionado ya no existe. Elige otro cliente',
  BUDGET_COMMERCIAL_NOT_FOUND: 'El comercial seleccionado ya no existe. Elige otro comercial',
  BUDGET_PRODUCT_NOT_QUOTABLE:
    'Alguno de los productos ya no se puede presupuestar. Elimina las líneas marcadas',
  BUDGET_BELOW_MINIMUM_PRICE:
    'Alguna línea queda por debajo del precio mínimo permitido. Corrige las líneas marcadas',
  BUDGET_SALE_MODE_NOT_ALLOWED: 'Algunos productos no se pueden vender en el modo elegido',
  BUDGET_PROMOTION_NOT_APPLICABLE:
    'La promoción de algunos productos ya no es válida. Vuelve a elegirla',
  BUDGET_PROMOTION_NOT_DEFAULT: 'Este cliente tiene una promoción fija para algunos productos',
  budgets: {
    list: {
      title: 'Presupuestos',
      subtitle: 'Presupuestos',
      newBudget: 'Nuevo presupuesto',
      searchPlaceholder: 'Buscar por nº de presupuesto o cliente',
      openingPreview: 'Generando vista previa…',
      status: {
        all: 'Todos los estados',
        active: 'En vigor',
        expired: 'Caducado'
      },
      columns: {
        number: 'Nº presupuesto',
        client: 'Cliente',
        date: 'Fecha',
        validUntil: 'Fecha validez',
        commercial: 'Comercial',
        status: 'Estado'
      },
      pendingClient: 'Pendiente de alta',
      empty: 'No hay presupuestos que coincidan con la búsqueda'
    },
    preload: {
      added:
        '{n} producto añadido desde el recomendador | {n} productos añadidos desde el recomendador'
    },
    page: {
      title: 'Generar Presupuesto',
      subtitle: 'Generar Presupuesto'
    },
    header: {
      client: 'Cliente',
      clientPlaceholder: 'Selecciona un cliente',
      manualClient: 'Cliente no dado de alta (escribir nombre)',
      manualClientPlaceholder: 'Nombre del cliente',
      freeClientPending:
        'El backend todavía no admite clientes libres. Selecciona un cliente del listado.',
      clientSearchPlaceholder: 'Buscar cliente...',
      commercial: 'Comercial',
      commercialPlaceholder: 'Selecciona un comercial',
      commercialSearchPlaceholder: 'Buscar comercial…',
      date: 'Fecha',
      validUntil: 'Válido hasta (7 días)',
      attention: 'A la atención de',
      attentionPlaceholder: 'Contacto (opcional)'
    },
    catalog: {
      title: 'Catálogo',
      searchPlaceholder: 'Busca por nombre o referencia',
      allCategories: 'Todas las categorías',
      empty: 'No hay productos que coincidan con la búsqueda',
      add: 'Añadir al presupuesto',
      added: 'Añadido al presupuesto',
      referenceInline: 'Ref. {reference}',
      newBadge: 'Novedad'
    },
    clientChange: {
      title: 'Cambiar de cliente',
      description:
        'Los precios especiales y las promociones dependen del cliente. Si lo cambias se vaciarán las líneas del presupuesto.',
      confirm: 'Cambiar y vaciar líneas',
      cancel: 'Cancelar'
    },
    prices: {
      rate: 'Tarifa',
      max: 'Ref. alta',
      min: 'Mínimo',
      mode: 'Precio moda'
    },
    lines: {
      title: 'Líneas del presupuesto',
      empty: 'Añade productos desde el catálogo para empezar',
      emptyHint: 'El precio mínimo de cada producto limita el descuento que puedes aplicar.',
      referenceInline: 'Ref. {reference}',
      columns: {
        reference: 'Ref.',
        product: 'Producto',
        saleMode: 'M',
        quantity: 'Cant.',
        boxes: 'Cajas',
        units: 'Unids',
        unitsShort: 'UD',
        kilos: 'Kilos',
        price: 'Precio',
        vat: 'IVA%',
        discountPercent: 'Dto %',
        discountAmount: 'Dto €',
        amount: 'Importe',
        actions: 'Acciones'
      },
      quantityLabels: {
        K: 'Piezas',
        C: 'Cajas',
        U: 'Unidades'
      },
      priceUnits: {
        kg: '€/Kg',
        unit: '€/Ud'
      },
      kilosHint: '≈ {kilos} kg',
      saleModeNotAllowed: 'Este producto no se puede vender en el modo elegido',
      rateTag: 'T',
      promotionTag: 'P',
      specialTag: 'E',
      freeTag: 'Libre',
      specialPrice: 'Precio especial',
      specialPriceOnRate: 'Tarifa {price}',
      specialPriceAgreed: 'Precio pactado {price}',
      specialPriceDiscount: '− {discount}',
      specialPriceResult: '= {price}',
      promotionFixed: 'Promoción {name}',
      promotionLabel: 'Promoción',
      promotionNone: 'Sin promoción',
      promotionNotApplicable: 'La promoción de este producto ya no es válida',
      promotionNotDefault: 'Este cliente tiene una promoción fija para este producto',
      belowMinimum: 'Precio por debajo del mínimo permitido',
      notQuotable: 'Este producto ya no se puede presupuestar',
      remove: 'Eliminar línea'
    },
    linePrices: {
      show: 'Ver precios ERP',
      title: 'Precios ERP (tiempo real)',
      rate: 'Tarifa',
      max: 'Ref. alta',
      min: 'Mín',
      mode: 'Precio Moda',
      mostAccepted: 'Más aceptado'
    },
    generalDiscount: {
      percent: 'Descuento general %',
      amount: 'Descuento general €',
      belowMinimum: 'El descuento general está provocando precios bajo mínimo en {count} línea(s).'
    },
    summary: {
      linesSubtotal: 'Subtotal líneas',
      generalDiscount: 'Dto. general',
      taxableBase: 'Base imponible',
      vat: 'IVA',
      vatRate: 'IVA {rate}%',
      vatRateBase: 'sobre {base}',
      total: 'Total'
    },
    errorsAlert: {
      belowMinimum: '{count} línea(s) por debajo del precio mínimo permitido',
      description: 'No se puede descargar ni enviar el presupuesto hasta corregirlas'
    },
    saved: {
      title: 'Presupuesto {number}',
      description: 'Guardado. El formulario queda en solo lectura.',
      newBudget: 'Nuevo presupuesto'
    },
    export: {
      save: 'Guardar',
      saved: 'Presupuesto {number} guardado',
      view: 'Ver',
      email: 'Email',
      pdf: 'PDF',
      download: 'Descargar PDF',
      close: 'Cerrar',
      previewTitle: 'Vista previa del presupuesto',
      blocked: {
        noLines: 'Añade productos al presupuesto para poder exportarlo o guardarlo',
        hasErrors: 'Corrige los errores del presupuesto para poder exportarlo',
        noClient: 'Selecciona un cliente para poder exportar el presupuesto',
        noCommercial: 'Selecciona un comercial para poder exportar el presupuesto',
        notSaved: 'Guarda el presupuesto para poder verlo, enviarlo o descargarlo'
      },
      compactSummary: {
        subtotal: 'Subtotal',
        taxableBase: 'Base',
        vat: 'IVA',
        total: 'Total'
      },
      pdfTexts: {
        title: 'PRESUPUESTO DE VENTA',
        promotion: 'Promoción {name}',
        number: 'Presupuesto Nº',
        client: 'Cliente',
        clientCode: 'Código de cliente',
        clientNif: 'NIF',
        clientBusinessName: 'Razón social',
        commercial: 'Comercial',
        date: 'Fecha',
        validUntil: 'Válido hasta',
        attention: 'A la atención de',
        page: 'Página {current} de {total}',
        currency: 'Euros',
        columns: {
          vat: 'IVA',
          kilos: 'Kg',
          discountPercent: 'DTO %',
          discountAmount: 'DTO €'
        },
        validityNote:
          'Este presupuesto tendrá una validez de 7 días naturales desde la fecha de emisión.'
      },
      emailSubject: 'Presupuesto Nicolás y Valero - {client}',
      emailBody:
        'Hola,\n\nTe adjunto el presupuesto de Nicolás y Valero por un total de {total}, válido hasta el {validUntil}.\n\nUn saludo.',
      emailToast: 'Se ha descargado el PDF. Adjúntalo al correo antes de enviarlo',
      generationError: 'No se ha podido generar el PDF del presupuesto'
    }
  }
}
