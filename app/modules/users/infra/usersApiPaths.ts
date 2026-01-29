export const USERS_API_PATHS = Object.freeze({
  list: '/users',
  roles: '/user/roles',
  create: '/user',
  changePassword: (id: string) => `/user/${id}/change-password`,
  update: (id: string) => `/user/${id}`
})
