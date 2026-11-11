// API pública de users para otros módulos (auth y budgets). Ver «Dependencias entre módulos» en AGENTS.md
export type { User, UserRole } from './domain'
export { usersRepository } from './infra'
