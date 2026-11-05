export type ClaimItemField =
  'product' | 'incidentReasonId' | 'affectedUnits' | 'description' | 'photos'

export type ClaimFieldErrors = Record<string, Partial<Record<ClaimItemField, true>>>

const ITEM_FIELDS: Record<string, ClaimItemField> = {
  productId: 'product',
  incidentReasonId: 'incidentReasonId',
  affectedUnits: 'affectedUnits',
  description: 'description'
}

const ITEM_KEY = /^items\.(\d+)\.(\w+)$/
const PHOTOS_PREFIX = 'photos_'

// productIds debe ser la misma lista, en el mismo orden, con la que se construyó `items` en el envío.
export const buildClaimFieldErrors = (
  errors: Record<string, string[]>,
  productIds: string[]
): ClaimFieldErrors => {
  const result: ClaimFieldErrors = {}

  const mark = (productId: string | undefined, field: ClaimItemField | undefined) => {
    if (!productId || !field) return

    result[productId] = { ...result[productId], [field]: true }
  }

  Object.keys(errors).forEach((key) => {
    const itemMatch = ITEM_KEY.exec(key)

    if (itemMatch) {
      mark(productIds[Number(itemMatch[1])], ITEM_FIELDS[itemMatch[2]!])
      return
    }

    if (key.startsWith(PHOTOS_PREFIX)) {
      const productId = key.slice(PHOTOS_PREFIX.length)
      if (productIds.includes(productId)) mark(productId, 'photos')
    }
  })

  return result
}
