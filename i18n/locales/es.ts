export default {
  pages: {},
  components: {
    loginForm: {
      email: 'Correo electrónico',
      password: 'Contraseña',
      submitCta: 'Iniciar sesión',
      resetPasswordCta: '¿Olvidaste tu contraseña?',

      rules: {
        email: {
          email: 'Correo electrónico inválido'
        },
        password: {
          required: 'La contraseña es obligatoria',
          min: 'La contraseña debe tener al menos 6 caracteres'
        }
      }
    },
    recoverPasswordForm: {
      email: 'Correo electrónico',
      submitCta: 'Recuperar contraseña',

      successTitle: 'Completado',
      successMessage: 'Se ha enviado un correo electrónico con un enlace para restablecer tu contraseña.',
      rules: {
        email: {
          email: 'Correo electrónico inválido'
        }
      }
    }
  },
  error: {
    404: 'No encontrado',
    401: 'No autorizado',
    403: 'Prohibido',
    500: 'Error interno del servidor',
    nyv: {

    }
  }
}
