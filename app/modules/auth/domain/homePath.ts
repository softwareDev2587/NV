import type { UserRole } from '~/modules/users/domain/UserRole'

// Primera página disponible de cada rol; debe ser una ruta que el rol tenga permitida
export const getHomePath = (role: UserRole | undefined): string =>
  role === 'admin' || role === 'commercial' ? '/clients' : '/maps'
