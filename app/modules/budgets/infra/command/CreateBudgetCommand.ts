import type { BudgetSaleModeDto } from '../dto'

export type CreateBudgetLineCommand = {
  productId: string
  saleMode: BudgetSaleModeDto
  quantity: number
  price: number
  discountPercent: number
  discountAmount: number
  // Promoción elegida por el comercial; null con predeterminada, precio especial o sin promoción
  promotionId: string | null
}

// Solo los datos del comercial: los importes los calcula el servidor.
export type CreateBudgetCommand = {
  // Cliente del listado, o bien clientName si no está dado de alta (uno de los dos).
  clientId?: string
  clientName?: string
  commercialId: string
  date: string // 'YYYY-MM-DD'
  attention: string // se recorta; vacío → el servidor guarda null
  lines: CreateBudgetLineCommand[]
  generalDiscount: { percent: number; amount: number }
}
