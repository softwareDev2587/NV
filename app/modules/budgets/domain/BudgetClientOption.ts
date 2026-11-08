import type { Client } from '~/modules/clients/domain'
import { capitalizeWords } from '~/modules/shared/utils/text'

// Cliente del presupuesto: siempre uno real del listado.
export type BudgetClientOption = { id: string; label: string; client: Client }

export const buildBudgetClientOption = (client: Client): BudgetClientOption => {
  return {
    id: client.id,
    label: capitalizeWords(client.townName ? `${client.name} - ${client.townName}` : client.name),
    client
  }
}
