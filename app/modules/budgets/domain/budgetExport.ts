import type { BudgetClientOption } from './BudgetClientOption'
import type { BudgetCommercialOption } from './BudgetCommercialOption'

export type BudgetExportBlockReason = 'noLines' | 'hasErrors' | 'noClient' | 'noCommercial'

type BudgetExportState = {
  linesCount: number
  hasErrors: boolean
  client: BudgetClientOption | null
  commercial: BudgetCommercialOption | null
}

// Motivo por el que no se puede ver, enviar ni descargar el presupuesto; null si se puede.
// Prioridad: sin líneas → con errores → sin cliente → sin comercial.
export const resolveBudgetExportBlockReason = ({
  linesCount,
  hasErrors,
  client,
  commercial
}: BudgetExportState): BudgetExportBlockReason | null => {
  if (linesCount === 0) return 'noLines'
  if (hasErrors) return 'hasErrors'
  if (!client) return 'noClient'
  if (!commercial) return 'noCommercial'
  return null
}
