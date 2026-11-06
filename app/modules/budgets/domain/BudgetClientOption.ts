import type { Client } from '~/modules/clients/domain'
import { capitalizeWords } from '~/modules/shared/utils/text'

export const PENDING_BUDGET_CLIENT_ID = 'pending'

// Cliente del presupuesto: uno real del listado o «Pendiente de alta (a mi nombre)».
export type BudgetClientOption =
  | { id: typeof PENDING_BUDGET_CLIENT_ID; type: 'pending'; label: string }
  | { id: string; type: 'client'; label: string; client: Client }

export const buildPendingBudgetClientOption = (label: string): BudgetClientOption => {
  return {
    id: PENDING_BUDGET_CLIENT_ID,
    type: 'pending',
    label
  }
}

export const buildBudgetClientOption = (client: Client): BudgetClientOption => {
  return {
    id: client.id,
    type: 'client',
    label: capitalizeWords(client.townName ? `${client.name} - ${client.townName}` : client.name),
    client
  }
}
