export default {
  claims: {
    common: {
      back: 'Volver',
      phone: '(+34) 968 86 30 34',
      phoneHref: '+34968863034',
      email: "nicolasyvalero{'@'}nicolasyvalero.es",
      emailCta: 'Enviar email'
    },
    stepper: {
      step: 'PASO {current} DE {total}'
    },
    step1: {
      title: '¿Algún problema con tu pedido?',
      subtitle: 'Introduce el número de albarán que aparece en tu documento de entrega.',
      deliveryNoteLabel: 'Número de albarán *',
      deliveryNotePlaceholder: 'Ej. 2024-58321',
      submitCta: 'Siguiente',
      demoHint: 'Demo: un albarán que empiece por "0" simula que no existe.',
      errorTitle: 'No encontramos ese albarán',
      errorSubtitle: 'Revisa el número o contacta con nuestro equipo y te ayudamos.'
    },
    step2: {
      title: '¿Qué productos tienen incidencia?',
      subtitle: 'Albarán {number} · Selecciona uno o varios.',
      productReference: 'Ref. {reference} · {units} uds',
      continueCta: 'Continuar ({count} artículo) | Continuar ({count} artículos)'
    },
    step3: {
      title: 'Cuéntanos qué ha pasado',
      subtitle: 'Una breve descripción y, si puedes, alguna foto.',
      productReference: 'Ref. {reference}',
      reasonLabel: 'Motivo de la incidencia *',
      reasonPlaceholder: 'Selecciona un motivo',
      descriptionLabel: 'Descripción de la incidencia *',
      descriptionPlaceholder: 'Ej. El envase llegó roto, faltan unidades...',
      attachPhotoCta: 'Hacer foto o elegir de galería',
      removePhotoCta: 'Quitar foto',
      photoLimitError: 'Puedes adjuntar hasta 3 fotos por producto.',
      photoSizeError: 'Cada foto debe pesar menos de 10 MB.',
      submitCta: 'Enviar reclamación'
    },
    reasons: {
      damaged_or_defective: 'Producto en mal estado o defectuoso',
      incorrect_price: 'Precio erróneo',
      incorrect_quantity: 'Cantidad o peso erróneo',
      not_what_i_ordered: 'No es lo que había pedido',
      product_has_not_arrived: 'El producto no ha llegado',
      other_issue: 'Otra incidencia'
    },
    success: {
      title: 'Incidencia registrada',
      subtitle:
        'Gracias. Nuestro equipo la revisará y te contactará en un plazo de 24–48 h laborables.',
      trackingLabel: 'N.º DE SEGUIMIENTO',
      backHomeCta: 'Volver al inicio'
    },
    footer: {
      company: 'NICOLÁS Y VALERO S.R.L.'
    },
    errors: {
      DELIVERY_NOTE_NOT_FOUND: 'No encontramos ese albarán',
      CLAIM_SUBMIT_FAILED: 'No hemos podido enviar tu reclamación. Inténtalo de nuevo.'
    },
    incidents: {
      page: {
        title: 'Incidencias',
        subtitle: 'Gestión de incidencias',
        detailTitle: 'Detalle de incidencia'
      },
      detail: {
        subtitle: 'Consulta la información y el estado de la incidencia.',
        summary: {
          incidentNumber: 'Número de incidencia',
          deliveryNoteNumber: 'N.º de albarán',
          createdAt: 'Fecha de creación',
          registeredAt: 'Hora de registro'
        },
        product: {
          title: 'Producto afectado',
          reference: 'Referencia: {reference}',
          affectedUnits: 'Cantidad afectada',
          units: '{count} unidad | {count} unidades'
        },
        info: {
          title: 'Información de la incidencia',
          reason: 'Razón de la incidencia',
          description: 'Descripción',
          photos: 'Imágenes adjuntas ({count})',
          expandPhoto: 'Ampliar imagen'
        },
        client: {
          title: 'Detalles del cliente',
          idClient: 'ID Cliente',
          name: 'Nombre comercial',
          businessName: 'Razón social',
          cif: 'CIF',
          email: 'Email',
          phone: 'Teléfono'
        },
        status: {
          title: 'Estado de la incidencia',
          current: 'Estado actual',
          change: 'Cambiar estado',
          save: 'Guardar estado',
          saved: 'Estado actualizado'
        },
        photosModal: {
          title: 'Imagen adjunta',
          counter: '{current} de {total}',
          previous: 'Imagen anterior',
          next: 'Imagen siguiente'
        }
      },
      table: {
        incidentNumber: 'N.º de incidencia',
        idClient: 'ID Cliente',
        name: 'Nombre comercial',
        businessName: 'Razón social',
        cif: 'CIF',
        phone: 'Teléfono',
        createdAt: 'Fecha de incidencia',
        status: 'Estado'
      },
      filters: {
        clientPlaceholder: 'Buscar por ID, nombre, razón social o CIF...',
        allStatuses: 'Todos los estados'
      },
      statuses: {
        pending: 'Pendiente',
        in_progress: 'En trámite',
        rejected: 'Rechazada',
        closed: 'Cerrada'
      },
      errors: {
        INCIDENT_NOT_FOUND: 'No encontramos esa incidencia',
        INCIDENT_INVALID_STATUS: 'El estado indicado no es válido'
      }
    }
  }
}
