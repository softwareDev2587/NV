import type { BudgetClientOption } from './BudgetClientOption'

export type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient'

type BudgetExportState = {
  linesCount: number
  hasErrors: boolean
  client: BudgetClientOption | null
}

// Motivo por el que no se puede ver, enviar ni descargar el presupuesto; null si se puede.
// Prioridad: sin líneas → con errores → sin cliente.
export const resolveBudgetExportBlockReason = ({
  linesCount,
  hasErrors,
  client
}: BudgetExportState): BudgetExportBlockReason | null => {
  if (linesCount === 0) return 'noLines'
  if (hasErrors) return 'hasErrors'
  if (!client) return 'noClient'
  return null
}
