export default {
  pages: {},
  components: {
    loginForm: {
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
  }
}
