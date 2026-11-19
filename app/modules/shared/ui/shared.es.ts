export default {
  common: {
    logout: 'Cerrar sesión',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    error: 'Error'
  },
  sideBar: {
    users: 'Usuarios',
    clients: 'Clientes',
    products: 'Productos',
    budget: 'Presupuestos',
    recommender: 'Recomendador',
    maps: 'Prospección',
    incidents: 'Incidencias',
    commercialManagement: 'Gestión Comercial',
    aiChat: 'Chat IA'
  },
  tablePagination: {
    of: 'de',
    records: 'registro | registros',
    pageSize: '{n} / página',
    pageSizeLabel: 'Registros por página',
    goTo: 'Ir a',
    goToPage: 'Ir a página',
    pageSuffix: 'página'
  },
  clearFilters: {
    label: 'Limpiar filtros',
    badge: '{n} filtros aplicados'
  },
  validation: {
    required: 'Este campo es obligatorio',
    email: 'Debe ser un email válido',
    passwordMinLength: 'La contraseña debe tener al menos 6 caracteres',
    passwordRegex: 'La contraseña debe tener al menos una mayúscula, una minúscula y un número'
  },
  error: {
    nyv: {
      common: {
        unauthorized: 'No autorizado',
        bad_request: 'Validación fallida (faltan campos o tipo inválido).',
        forbidden: 'No tienes permisos para realizar esta acción.'
      },
      user: {
        not_found: 'Usuario no encontrado',
        duplicated: 'El usuario ya existe (normalmente email duplicado).'
      },
      shared: {
        'upload-file': {
          exception: 'Error al subir el archivo.'
        }
      }
    }
  }
}
