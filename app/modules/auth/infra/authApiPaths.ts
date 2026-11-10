export const AUTH_API_PATHS = Object.freeze({
  // Backend: solo los llaman las rutas de server/api/auth
  login: '/user/auth/login',
  logout: '/user/auth/logout',
  refreshToken: '/user/auth/refresh-token',
  // Rutas de Nuxt que crean y borran la sesión: las llama authRepository desde el navegador
  sessionLogin: '/api/auth/login',
  sessionLogout: '/api/auth/logout'
})
