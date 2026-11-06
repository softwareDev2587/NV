// TODO: eliminar este mock (y la flag runtimeConfig.public.useBudgetMocks) cuando el backend
// exponga GET /budgets y GET /budgets/:id.
import type {
  BudgetDetailDto,
  BudgetDetailLineDto,
  BudgetListItemDto,
  BudgetStatusDto,
  BudgetsDto
} from '../dto'
import type { BudgetsQuery } from '../queries'
import { BUDGET_CATALOG_SEED } from './budgetCatalogMock'

const MOCK_DELAY_MS = 600

const COMMERCIALS = [
  { id: 'c1', fullName: 'Laura Martínez' },
  { id: 'c2', fullName: 'Carlos Ruiz' },
  { id: 'c3', fullName: 'Marta Sánchez' },
  { id: 'c4', fullName: 'Pablo Gómez' }
]

const CLIENT_NAMES = [
  'Restaurante El Olivo',
  'Bar La Plaza',
  'Hotel Mediterráneo',
  'Gastrobar Sabores',
  'Cafetería Central',
  'Casa Pepe',
  'Bodega La Huerta',
  'Mesón Castellano',
  'Taberna del Puerto',
  'Catering Valencia',
  'Asador Los Pinos',
  'Pastelería Dulce Vida',
  'Hostal Buenavista',
  'Restaurante Mar y Tierra',
  'Bistró Gourmet',
  'Casa Rural El Molino',
  'Tapas y Vinos',
  'Eventos Levante'
]

// 3 presupuestos sin cliente dado de alta.
const PENDING_CLIENT_INDEXES = new Set([4, 11, 19])

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

const addDays = (date: string, days: number): string => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  const result = new Date(Date.UTC(year, month - 1, day + days))
  return `${result.getUTCFullYear()}-${pad(result.getUTCMonth() + 1)}-${pad(result.getUTCDate())}`
}

const buildLines = (index: number): BudgetDetailLineDto[] => {
  const count = (index % 5) + 1
  return Array.from({ length: count }, (_, lineIndex) => {
    const productIndex = (index * 3 + lineIndex * 4) % BUDGET_CATALOG_SEED.length
    const [description, packaging, , , , erpDiscount, rate] = BUDGET_CATALOG_SEED[productIndex]!
    const hasLineDiscount = (index + lineIndex) % 4 === 0
    return {
      productId: String(productIndex + 1),
      description,
      packaging,
      quantity: ((index + lineIndex) % 6) + 1,
      price: rate,
      erpDiscountPercent: erpDiscount,
      discountPercent: hasLineDiscount ? 5 : 0,
      discountAmount: 0
    }
  })
}

const buildBudget = (index: number): BudgetDetailDto => {
  const number = index + 1
  const date = addDays('2026-10-01', index) // fechas distintas: orden por fecha estable
  const generalDiscount =
    number % 5 === 0
      ? { percent: 5, amount: 0 }
      : number % 7 === 0
        ? { percent: 0, amount: 10 }
        : { percent: 0, amount: 0 }

  return {
    id: String(number),
    number: `PRE-2026-${pad(number, 4)}`,
    clientName: PENDING_CLIENT_INDEXES.has(index)
      ? null
      : CLIENT_NAMES[index % CLIENT_NAMES.length]!,
    date,
    validUntil: addDays(date, 7),
    commercial: COMMERCIALS[index % COMMERCIALS.length]!,
    // Aproximadamente 2/3 «En vigor».
    status: index % 3 === 2 ? 'finished' : 'in_progress',
    attention: number % 2 === 0 ? 'Departamento de compras' : null,
    lines: buildLines(index),
    generalDiscount
  }
}

const budgets: BudgetDetailDto[] = Array.from({ length: 25 }, (_, index) => buildBudget(index))

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const toListItem = (budget: BudgetDetailDto): BudgetListItemDto => ({
  id: budget.id,
  number: budget.number,
  clientName: budget.clientName,
  date: budget.date,
  validUntil: budget.validUntil,
  commercial: { ...budget.commercial },
  status: budget.status as BudgetStatusDto
})

// Fecha descendente y, si empatan, número descendente.
const byDateThenNumberDesc = (a: BudgetDetailDto, b: BudgetDetailDto) => {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  return b.number.localeCompare(a.number)
}

export const budgetsMock = {
  getBudgets: async (query: BudgetsQuery = {}): Promise<BudgetsDto> => {
    await wait(MOCK_DELAY_MS)

    const page = query.page && query.page > 0 ? query.page : 1
    const limit = query.limit && query.limit > 0 ? query.limit : 10
    const search = query.search?.trim().toLowerCase()

    const filtered = budgets
      .filter((budget) => {
        if (query.status && budget.status !== query.status) return false
        if (!search) return true
        return (
          budget.number.toLowerCase().includes(search) ||
          (budget.clientName?.toLowerCase().includes(search) ?? false)
        )
      })
      .sort(byDateThenNumberDesc)

    const start = (page - 1) * limit

    return {
      pagination: { total: filtered.length, page, limit },
      items: filtered.slice(start, start + limit).map(toListItem)
    }
  },

  getBudget: async (id: string): Promise<BudgetDetailDto> => {
    await wait(MOCK_DELAY_MS)

    const budget = budgets.find((item) => item.id === id)
    if (!budget) {
      // Con la forma de FetchError<Error>.
      throw {
        statusCode: 404,
        message: 'Budget not found',
        data: {
          statusCode: 404,
          timestamp: new Date().toISOString(),
          path: `/budgets/${id}`,
          method: 'GET',
          message: 'Budget not found',
          errorCode: 'budget.notFound'
        }
      }
    }

    return {
      ...budget,
      commercial: { ...budget.commercial },
      lines: budget.lines.map((line) => ({ ...line })),
      generalDiscount: { ...budget.generalDiscount }
    }
  }
}
