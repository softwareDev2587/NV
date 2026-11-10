import { capitalizeWords } from '~/modules/shared/utils/text'
import type { User } from '~/modules/users'

// Comercial responsable del presupuesto.
export type BudgetCommercialOption = {
  id: string
  label: string
}

type CommercialOptionSource = Pick<User, 'id' | 'fullName'>

const toBudgetCommercialOption = (user: CommercialOptionSource): BudgetCommercialOption => {
  return { id: user.id, label: capitalizeWords(user.fullName) }
}

export const buildBudgetCommercialOption = (user: User): BudgetCommercialOption =>
  toBudgetCommercialOption(user)

// Usuario de la sesión (auth): solo trae id y nombre completo
export const buildSessionBudgetCommercialOption = (
  user: CommercialOptionSource
): BudgetCommercialOption => toBudgetCommercialOption(user)
