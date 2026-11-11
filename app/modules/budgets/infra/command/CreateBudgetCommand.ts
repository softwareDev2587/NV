export type CreateBudgetLineCommand = {
  productId: string
  quantity: number
  price: number
  erpDiscountPercent: number
  discountPercent: number
  discountAmount: number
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
