import type { BudgetStatusDto } from '../dto'

export type BudgetsQuery = {
  page?: number
  limit?: number
  search?: string // nº de presupuesto o nombre de cliente; no se envía si está vacío
  status?: BudgetStatusDto // no se envía con «Todos los estados»
}
