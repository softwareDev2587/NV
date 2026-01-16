export default {
  pages: {},
  components: {
    loginForm: {
      email: 'Correo electrónico',
      password: 'Contraseña',
      rules: {
        email: {
          email: 'Correo electrónico inválido'
        },
        password: {
          required: 'La contraseña es obligatoria',
          min: 'La contraseña debe tener al menos 6 caracteres'
        }
      }
    }
  },
  error: {
    404: 'No encontrado',
    401: 'No autorizado',
    403: 'Prohibido',
    500: 'Error interno del servidor'
  }
}
