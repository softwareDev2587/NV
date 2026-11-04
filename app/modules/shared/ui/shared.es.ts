export default {
  sideBar: {
    users: 'Usuarios',
    clients: 'Clientes',
    products: 'Productos',
    budget: 'Generar Presupuesto',
    maps: 'Prospección',
    incidents: 'Incidencias',
    commercialManagement: 'Gestión Comercial',
    aiChat: 'Chat IA'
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
