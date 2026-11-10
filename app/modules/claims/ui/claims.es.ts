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
      subtitle:
        'Introduce la serie y el número de albarán que aparecen en tu documento de entrega.',
      seriesLabel: 'Serie *',
      seriesPlaceholder: 'Ej. PS26',
      numberLabel: 'Número *',
      numberPlaceholder: 'Ej. 3074',
      helpCta: '¿Qué son la serie y el número?',
      helpText:
        'La serie combina letras y cifras (por ejemplo, PS26) y el número solo lleva dígitos. Escribe cada uno en su campo tal y como figuran en tu albarán. Si no los encuentras, llámanos y te ayudamos.',
      submitCta: 'Siguiente',
      demoHint:
        'Demo: el número 99999 simula que el albarán no existe y el 11111, que no tiene productos.',
      errorTitle: 'No encontramos ningún albarán con esa serie y número',
      errorSubtitle: 'Revisa los datos o contacta con nuestro equipo y te ayudamos.'
    },
    step2: {
      title: '¿Qué productos tienen incidencia?',
      subtitle: 'Albarán {series} / {number} · Selecciona uno o varios.',
      productReference: 'Ref. {reference} · {units} uds',
      empty: 'Este albarán no tiene productos que se puedan reclamar.',
      continueCta: 'Continuar ({count} artículo) | Continuar ({count} artículos)'
    },
    step3: {
      title: 'Cuéntanos qué ha pasado',
      subtitle: 'Una breve descripción y, si puedes, alguna foto.',
      productReference: 'Ref. {reference}',
      reasonLabel: 'Motivo de la incidencia *',
      reasonPlaceholder: 'Selecciona un motivo',
      affectedUnitsLabel: 'Unidades afectadas *',
      affectedUnitsHelp: 'Máximo {units}',
      affectedUnitsError: 'Indica una cantidad mayor que 0 y de como máximo {units}',
      descriptionLabel: 'Descripción de la incidencia *',
      descriptionCounter: '{count}/{max}',
      descriptionPlaceholder: 'Ej. El envase llegó roto, faltan unidades...',
      attachPhotoCta: 'Hacer foto o elegir de galería',
      removePhotoCta: 'Quitar foto',
      photoLimitError: 'Puedes adjuntar hasta 3 fotos por producto.',
      photoSizeError: 'Cada foto debe pesar menos de 10 MB.',
      photoTypeError: 'Formato no admitido. Usa JPG, PNG, WEBP o HEIC.',
      photoClaimLimitError: 'Puedes adjuntar como máximo 20 fotos por reclamación.',
      photoTotalSizeError: 'Las fotos no pueden superar 100 MB en total.',
      fieldErrors: {
        product: 'Este producto ya no se puede reclamar. Vuelve a consultar el albarán.',
        incidentReasonId: 'Este motivo ya no está disponible. Elige otro.',
        affectedUnits: 'Indica una cantidad mayor que 0 y de como máximo {units}.',
        description: 'Describe la incidencia (máximo 2000 caracteres).',
        photos: 'Revisa las fotos: de 1 a 3, en JPG, PNG, WEBP o HEIC.'
      },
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
      DELIVERY_NOTE_NOT_FOUND: 'El albarán ya no está disponible para reclamaciones.',
      CLAIM_VALIDATION_ERROR: 'Revisa los campos marcados.',
      PHOTO_TOO_LARGE: 'Alguna foto supera los 10 MB o el total supera los 100 MB.',
      RATE_LIMITED:
        'Has hecho demasiados intentos. Espera {seconds} segundos y vuelve a intentarlo.',
      CLAIM_SUBMIT_FAILED:
        'No hemos podido registrar tu reclamación. Inténtalo de nuevo en unos minutos.'
    },
    incidents: {
      page: {
        title: 'Incidencias',
        subtitle: 'Gestión de incidencias',
        detailTitle: 'Detalle de incidencia'
      },
      detail: {
        summary: {
          deliveryNoteLabel: 'Albarán',
          createdAtLabel: 'Fecha de registro',
          deliveryNoteNumber: 'Albarán {number}',
          createdAt: '{date}, {time}'
        },
        product: {
          title: 'Producto afectado',
          reference: 'Referencia: {reference}',
          affectedUnits: 'Cantidad afectada',
          units: '{count} unidad | {count} unidades'
        },
        info: {
          title: 'Motivo de la reclamación',
          description: 'Descripción del cliente',
          noDescription: 'El cliente no ha añadido descripción.',
          photos: 'Imágenes adjuntas ({count})',
          expandPhoto: 'Ampliar imagen',
          photoUnavailable: 'Vista previa no disponible',
          downloadPhoto: 'Descargar'
        },
        client: {
          title: 'Detalles del cliente',
          idClient: 'ID Cliente',
          name: 'Nombre comercial',
          businessName: 'Razón social',
          cif: 'CIF',
          email: 'Email',
          phone: 'Teléfono',
          copy: 'Copiar {value}',
          copied: 'Copiado'
        },
        status: {
          title: 'Estado de la incidencia',
          change: 'Cambiar estado',
          save: 'Guardar estado',
          unchanged: 'Sin cambios',
          saved: 'Estado actualizado'
        },
        comments: {
          title: 'Comentarios ({count})',
          placeholder: 'Escribe una anotación interna sobre esta incidencia…',
          add: 'Añadir comentario',
          empty: 'Todavía no hay comentarios.',
          edited: 'editado',
          edit: 'Editar',
          save: 'Guardar',
          cancel: 'Cancelar',
          delete: 'Eliminar',
          deleteTitle: 'Eliminar comentario',
          deleteConfirm: 'Esta acción no se puede deshacer.',
          counter: '{count}/{max}',
          added: 'Comentario añadido',
          updated: 'Comentario actualizado',
          deleted: 'Comentario eliminado',
          errors: {
            required: 'Escribe un comentario.',
            tooLong: 'El comentario no puede superar los {max} caracteres.'
          }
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
        client: 'Cliente',
        idClientValue: 'ID {id}',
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
        allStatuses: 'Todos los estados',
        onlyPending: 'Solo pendientes'
      },
      statuses: {
        pending: 'Pendiente',
        in_progress: 'En trámite',
        rejected: 'Rechazada',
        closed: 'Cerrada'
      },
      errors: {
        INCIDENT_NOT_FOUND: 'La incidencia no existe o ha sido eliminada.',
        INCIDENT_INVALID_STATUS: 'El estado indicado no es válido',
        INCIDENT_COMMENT_INVALID: 'El comentario no es válido.',
        INCIDENT_COMMENT_NOT_FOUND: 'El comentario no existe o ha sido eliminado.',
        generic: 'No hemos podido completar la operación. Inténtalo de nuevo.'
      }
    }
  }
}
