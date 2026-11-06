import { capitalizeWords } from '~/modules/shared/utils/text'
import type { User } from '~/modules/users/domain'

// Comercial responsable del presupuesto.
export type BudgetCommercialOption = {
  id: string
  label: string
}

export const buildBudgetCommercialOption = (user: User): BudgetCommercialOption => {
  return { id: user.id, label: capitalizeWords(user.fullName) }
}

export const buildSessionBudgetCommercialOption = (user: {
  id: string
  fullName: string
}): BudgetCommercialOption => {
  return { id: user.id, label: capitalizeWords(user.fullName) }
}
