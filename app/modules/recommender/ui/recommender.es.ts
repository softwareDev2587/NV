export default {
  recommender: {
    title: 'Recomendador',
    subtitle: 'Recomendador de productos',
    photos: {
      title: 'Fotos de la carta',
      counter: '{n}/{max}',
      takePhoto: 'Hacer foto',
      chooseGallery: 'Elegir de la galería',
      uploadPdf: 'Subir PDF',
      hint: 'Fotografía la carta del restaurante o sube su PDF. Puedes añadir varias fotos si ocupa más de una página.',
      alt: 'Foto {n} de la carta',
      pdfAlt: 'Página {page} del PDF de la carta',
      pdfBadge: 'PDF · pág. {page}',
      remove: 'Quitar la foto {n}',
      processError: 'No se ha podido procesar una de las fotos. Prueba con otra',
      pdfTooLarge: 'El PDF pesa más de 20 MB. Prueba con otro o haz fotos de la carta',
      pdfError: 'No se ha podido leer el PDF. Puede estar protegido con contraseña o dañado',
      pdfPagesSkipped: 'Se han añadido {n} de {total} páginas del PDF'
    },
    questionnaire: {
      title: 'Contexto del cliente',
      hint: 'Todas las preguntas son opcionales. Lo que respondas ayuda a elegir mejor los productos.',
      answeredCount: '{n} de 6 respondidas',
      answered: 'Respondida',
      clear: 'Borrar respuestas',
      production: {
        title: '¿Qué productos o preparaciones hace desde cero y cuáles compra ya preparados?',
        styles: {
          fromScratch: 'Elaboración propia casi completa',
          preparedIngredients: 'Compra ingredientes limpios, cortados o porcionados',
          basesAndSauces: 'Utiliza bases, salsas o preparaciones intermedias',
          readyToRegenerate: 'Utiliza platos listos para regenerar',
          dependsOnDish: 'Depende del plato'
        },
        dependsOnDishDetail: 'Indica cuáles'
      },
      priorities: {
        title: '¿Qué le interesa mejorar ahora mismo?',
        hint: 'Elige un máximo de dos prioridades',
        options: {
          reduceCost: 'Reducir coste por ración',
          saveTime: 'Ahorrar tiempo o suplir falta de personal',
          reduceWaste: 'Reducir mermas',
          consistentQuality: 'Mantener una calidad constante',
          improveQuality: 'Mejorar calidad o diferenciarse',
          newProducts: 'Incorporar novedades, productos de temporada o fuera de carta'
        }
      },
      service: {
        title:
          '¿Qué volumen de servicio tiene, cómo organiza la preparación y qué platos suele vender más por semana?',
        regularCovers: 'Comensales en un día habitual',
        peakCovers: 'Comensales en un día fuerte',
        demand: 'Demanda',
        demandOptions: { stable: 'Estable', irregular: 'Irregular' },
        preparation: 'Preparación',
        preparationOptions: {
          onDemand: 'Al momento',
          inAdvance: 'Con antelación',
          both: 'Ambas'
        },
        bestSellers: 'Platos más vendidos por semana'
      },
      storage: {
        title: '¿Qué capacidad de almacenamiento y qué equipos tiene disponibles?',
        freezer: 'Congelación',
        freezerOptions: { none: 'Ninguna', limited: 'Limitada', large: 'Amplia' },
        fridge: 'Refrigeración',
        fridgeOptions: { limited: 'Limitada', large: 'Amplia' },
        equipment: 'Equipos',
        equipmentOptions: {
          oven: 'Horno',
          fryer: 'Freidora',
          griddle: 'Plancha',
          microwave: 'Microondas',
          bainMarie: 'Baño maría'
        }
      },
      target: {
        title:
          '¿Qué producto concreto quiere cambiar o incorporar y qué condiciones debe cumplir la alternativa?',
        product: 'Producto o plato objetivo',
        current: 'Qué utiliza actualmente',
        issue: 'Qué le falla',
        issuePlaceholder: 'Precio, calidad, tamaño, rendimiento, disponibilidad…',
        desiredPrice: 'Precio de compra o coste por ración deseado',
        desiredPricePlaceholder: 'Si se conoce',
        requirements: 'Requisitos imprescindibles',
        requirementsPlaceholder: 'Alérgenos, origen, calibre, marca u otros'
      },
      productState: {
        title: '¿Trabaja con producto fresco, congelado o ambos?',
        options: { fresh: 'Fresco', frozen: 'Congelado', both: 'Ambos' }
      }
    },
    progress: {
      title: 'Analizando la carta',
      steps: {
        read: 'Leer la carta',
        catalog: 'Revisar el catálogo',
        choose: 'Elegir productos'
      },
      stepState: {
        pending: 'pendiente',
        active: 'en curso',
        done: 'hecho'
      },
      // Se anuncia a lectores de pantalla al cambiar de paso
      announce: 'Paso {n} de 3: {step}',
      messages: {
        reading: [
          'Analizando las imágenes…',
          'Extrayendo los platos y las secciones…',
          'Identificando el tipo de cocina…',
          'Eligiendo las familias del catálogo…'
        ],
        matching: [
          'Verificando el catálogo…',
          'Comparando los platos con los productos…',
          'Buscando productos complementarios…',
          'Ordenando por relevancia…'
        ]
      },
      slow: 'Las cartas largas pueden tardar hasta un minuto',
      pages: 'Páginas enviadas'
    },
    result: {
      analysis: 'Análisis de la carta',
      noCuisine: 'Carta sin tipo de cocina identificado',
      stats: {
        dishes: '{n} plato | {n} platos',
        sections: '{n} sección | {n} secciones',
        products: '{n} producto | {n} productos'
      },
      dishes: 'Platos detectados',
      sectionCount: '{n} plato | {n} platos',
      covered: 'Con producto recomendado',
      coveredDish: '{dish} (con producto recomendado)',
      showMore: 'Ver {n} más',
      showLess: 'Ver menos',
      context: 'Contexto:',
      editContext: 'Editar contexto',
      alternative: 'Alternativas para {product}',
      alternativeHint: 'Productos del catálogo que pueden sustituir o incorporar lo que busca',
      noAlternatives: 'No hemos encontrado alternativas en el catálogo para {product}',
      direct: 'Para su carta',
      directHint: 'Productos que encajan con los platos de la carta',
      suggested: 'Recomendados',
      suggestedHint: 'Productos complementarios que pueden interesarle',
      forDishes: 'Para:',
      moreDishes: '+{n}',
      moreDishesLabel: 'y {n} platos más',
      selectedCount: '{n} de {total} seleccionados',
      selectAll: 'Marcar todos',
      deselectAll: 'Desmarcar todos'
    },
    empty: {
      notMenu: {
        title: 'No se ha reconocido ninguna carta',
        description:
          'Prueba con fotos más nítidas y con buena luz, o añade más páginas de la carta.',
        action: 'Probar con otras fotos'
      },
      noProducts: {
        title: 'No hemos encontrado productos del catálogo para esta carta',
        description: 'Puedes añadir productos a mano desde el presupuesto.',
        action: 'Nueva carta'
      },
      error: {
        title: 'No se ha podido completar el análisis',
        description: 'Tus fotos se conservan: puedes reintentarlo.'
      }
    },
    errors: {
      session: 'La sesión ha caducado. Vuelve a iniciar sesión',
      forbidden: 'No tienes permisos para usar el recomendador',
      rateLimit: 'Has hecho muchos análisis seguidos. Espera un minuto y reintenta',
      failed: 'No se ha podido analizar la carta. Inténtalo de nuevo'
    },
    actions: {
      continue: 'Continuar',
      backToPhotos: 'Volver a las fotos',
      analyze: 'Analizar carta',
      cancel: 'Cancelar',
      retry: 'Reintentar',
      createBudget: 'Crear presupuesto ({n})',
      newMenu: 'Nueva carta'
    }
  }
}
