export default {
  mapsPage: {
    title: 'Prospección de mapas',
    subtitle: 'Prospección de mapas',
    prospection: {
      title: 'Configurar Búsqueda',
      searchZone: 'Buscar Zona',
      searchZonePlaceholder: 'Murcia, España',
      searchRadius: 'Radio de Búsqueda',
      mapTitle: 'Mapa de Prospectos',
      searchButton: 'Buscar Negocios',
      noResults: 'No se encontraron resultados',
      startSearch: 'Realiza una búsqueda para ver los resultados',
      showMap: 'Mapa',
      showList: 'Ver lista',
      userLocation: 'Tu ubicación',
      searchCenter: 'Zona de búsqueda'
    },
    reviews: {
      title: 'Reseñas destacadas',
      subtitle: 'Opiniones más relevantes en Google',
      empty: 'No hay reseñas disponibles',
      noComment: 'Sin comentario',
      anonymous: 'Usuario de Google',
      googleCount: '{count} reseñas en Google'
    },
    gallery: {
      title: 'Galería'
    },
    details: {
      title: 'Información',
      address: 'Dirección',
      phone: 'Teléfono',
      rating: 'Valoración',
      price: 'Precio',
      openInMaps: 'Abrir en Maps',
      notAvailable: 'No disponible',
      priceUnavailable: 'Sin datos'
    },
    reviewAnalyzer: {
      title: 'Analista de Reseñas IA',
      placeholder: 'Pregunta sobre las reseñas del restaurante...',
      emptyState: 'Pregunta algo sobre las reseñas para obtener un análisis detallado'
    },
    commercial: {
      title: 'Comercial asignado',
      noAssignment: 'Sin comercial asignado',
      noCommercial: 'Sin comercial',
      assignMe: 'Asignarme',
      unassign: 'Desasignar',
      change: 'Cambiar',
      addCommercial: 'Añadir',
      assignSuccess: 'Comercial asignado correctamente',
      unassignSuccess: 'Se ha desasignado el comercial correctamente',
      error: 'Error al gestionar la asignación del comercial',
      assignedToMe: 'Mi prospecto',
      assignedToOther: 'Asignado',
      forbiddenList: 'No tienes permisos para ver la lista de comerciales',
      modalTitle: 'Seleccionar comercial',
      searchPlaceholder: 'Buscar por nombre o email...',
      noCommercials: 'No se encontraron comerciales'
    },
    matchScore: {
      title: 'Probabilidad de cliente',
      description: 'Porcentaje de coincidencia con un cliente existente en la base de datos.'
    },
    client: {
      isClient: 'Cliente',
      myClient: 'Mi cliente',
      title: 'Cliente vinculado',
      notLinked: 'Sin cliente vinculado',
      linkedTo: 'Vinculado a: {name}',
      validateMatch: 'Validar como cliente',
      rejectMatch: 'Rechazar match',
      removeClient: 'Desvincular cliente',
      assignSuccess: 'Restaurante vinculado como cliente correctamente',
      removeSuccess: 'Cliente desvinculado correctamente',
      error: 'Error al gestionar la vinculación del cliente',
      confirmRejectTitle: '¿Rechazar match?',
      confirmRejectDescription:
        'Se desvinculará este restaurante del cliente. Esta acción se puede revertir.',
      confirmButton: 'Sí, rechazar',
      cancelButton: 'Cancelar'
    },
    blacklist: {
      subtitle: 'Lista negra',
      navButton: 'Lista negra',
      table: {
        name: 'Nombre',
        address: 'Dirección',
        rating: 'Valoración',
        reviewCount: 'Reseñas',
        createdAt: 'Fecha de bloqueo',
        actions: 'Acciones',
        searchPlaceholder: 'Buscar por nombre...',
        sortAsc: 'Valoración ascendente',
        sortDesc: 'Valoración descendente',
        empty: 'No hay lugares en la lista negra',
        removeSuccess: 'Lugar eliminado de la lista negra'
      },
      detail: {
        title: 'Lista negra',
        description:
          'Añade este lugar a la lista negra para que no aparezca en los resultados de búsqueda.',
        descriptionBlacklisted: 'Este lugar ya está en tu lista negra.',
        addButton: 'Añadir a lista negra',
        removeButton: 'Quitar de lista negra',
        addSuccess: 'Lugar añadido a la lista negra',
        removeSuccess: 'Lugar eliminado de la lista negra',
        confirmTitle: '¿Estás seguro?',
        confirmDescription:
          'Este lugar se añadirá a la lista negra y dejará de aparecer en los resultados de búsqueda.',
        confirmButton: 'Sí, añadir a lista negra',
        cancelButton: 'Cancelar'
      }
    }
  },
  geolocation: {
    error: 'Error al obtener la ubicación',
    permissionDenied:
      'Permiso de geolocalización denegado. Por favor, habilítalo en la configuración de tu navegador.',
    positionUnavailable: 'La ubicación no está disponible.',
    timeout: 'Se agotó el tiempo de espera para obtener la ubicación.'
  }
}
