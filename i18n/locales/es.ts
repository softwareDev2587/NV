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
      goBackCta: 'Volver al inicio',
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
    nyv: {
      common: {
        unauthorized: 'No autorizado',
      },
      user: {
        not_found: 'Usuario no encontrado'
      }
    },

  }
}
