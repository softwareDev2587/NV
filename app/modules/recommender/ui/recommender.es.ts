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
      analyze: 'Analizar carta',
      cancel: 'Cancelar',
      retry: 'Reintentar',
      createBudget: 'Crear presupuesto ({n})',
      newMenu: 'Nueva carta'
    }
  }
}
