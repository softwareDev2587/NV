export default {
  recommender: {
    title: 'Recomendador',
    subtitle: 'Recomendador',
    photos: {
      title: 'Fotos de la carta',
      counter: '{n}/{max}',
      takePhoto: 'Hacer foto',
      chooseGallery: 'Elegir de la galería',
      hint: 'Fotografía la carta del restaurante. Puedes añadir varias fotos si ocupa más de una página.',
      alt: 'Foto {n} de la carta',
      remove: 'Quitar la foto {n}',
      processError: 'No se ha podido procesar una de las fotos. Prueba con otra'
    },
    progress: {
      reading: 'Leyendo la carta…',
      matching: 'Buscando productos…'
    },
    result: {
      summary: '{cuisine} · {n} plato detectado | {cuisine} · {n} platos detectados',
      noCuisine: 'Carta',
      dishes: 'Platos detectados',
      direct: 'Para su carta',
      directHint: 'Productos que encajan con los platos de la carta',
      suggested: 'Recomendados',
      suggestedHint: 'Productos complementarios que pueden interesarle',
      forDishes: 'Para: {dishes}',
      forDishesMore: 'Para: {dishes} y {n} más'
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
      failed: 'No se ha podido analizar la carta. Inténtalo de nuevo'
    },
    actions: {
      analyze: 'Analizar carta',
      retry: 'Reintentar',
      createBudget: 'Crear presupuesto ({n})',
      newMenu: 'Nueva carta'
    }
  }
}
