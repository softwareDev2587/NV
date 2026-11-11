import type { BudgetClientOption } from './BudgetClientOption'
import type { BudgetCommercialOption } from './BudgetCommercialOption'

export type BudgetExportBlockReason =
  'noLines' | 'hasErrors' | 'noClient' | 'noCommercial' | 'notSaved'

type BudgetExportState = {
  linesCount: number
  hasErrors: boolean
  client: BudgetClientOption | null
  manualClientName?: string
  commercial: BudgetCommercialOption | null
  saved: boolean
}

// Motivo por el que no se puede ver, enviar ni descargar el presupuesto; null si se puede.
// Prioridad: sin líneas → con errores → sin cliente → sin comercial → sin guardar.
// 'notSaved' solo bloquea Ver, Email y PDF, nunca el botón Guardar.
export const resolveBudgetExportBlockReason = ({
  linesCount,
  hasErrors,
  client,
  manualClientName,
  commercial,
  saved
}: BudgetExportState): BudgetExportBlockReason | null => {
  if (linesCount === 0) return 'noLines'
  if (hasErrors) return 'hasErrors'
  if (!client && !manualClientName?.trim()) return 'noClient'
  if (!commercial) return 'noCommercial'
  if (!saved) return 'notSaved'
  return null
}
