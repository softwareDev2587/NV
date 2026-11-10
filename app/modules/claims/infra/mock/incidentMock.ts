import { CLAIM_LIMITS } from '../../domain/ClaimLimits'
import type {
  IncidentCommentDto,
  IncidentDetailDto,
  IncidentPhotoDto
} from '../dto/IncidentDetailDto'
import type { IncidentDto, IncidentsDto, IncidentStatusDto } from '../dto/IncidentDto'
import type { IncidentsQuery } from '../queries/IncidentsQuery'
import type { UpdateIncidentStatusCommand } from '../command/UpdateIncidentStatusCommand'
import type { CreateIncidentCommentCommand } from '../command/CreateIncidentCommentCommand'
import type { UpdateIncidentCommentCommand } from '../command/UpdateIncidentCommentCommand'

const MOCK_DELAY_MS = 600
const INCIDENTS_PATH = '/claims/incidents'

const VALID_STATUSES: IncidentStatusDto[] = ['pending', 'in_progress', 'rejected', 'closed']

type MockClient = {
  idClient: number
  name: string | null
  businessName: string | null
  cif: string | null
  email: string | null
  phone: string | null
}

type MockAuthor = { id: string; name: string }

// 'me' se resuelve al usuario de sesión al leer, para poder probar las acciones sobre comentarios propios
type MockComment = {
  id: string
  text: string
  createdAt: Date
  updatedAt: Date | null
  author: MockAuthor | 'me'
}

type MockIncident = {
  id: string
  incidentNumber: string
  client: MockClient
  createdAt: Date
  status: IncidentStatusDto
  deliveryNoteSeries: string
  deliveryNoteNumber: string
  product: {
    name: string
    reference: string
    affectedUnits: number
  }
  incidentReason: string
  description: string
  photos: IncidentPhotoDto[]
  comments: MockComment[]
}

type SeedRow = {
  id: string
  incidentNumber: string
  clientName: keyof typeof CLIENTS
  daysAgo: number
  hour: number
  minute: number
  status: IncidentStatusDto
  productReference: keyof typeof PRODUCTS
  affectedUnits: number
  incidentReason: string
  description: string
  photoCount: number
  deliveryNoteNumber: string
  includeHeicPhoto?: boolean
}

const CLIENTS = {
  'Sabor Andaluz': {
    idClient: 552,
    name: 'Sabor Andaluz',
    businessName: 'SABOR ANDALUZ, C.B.',
    cif: 'E-30012345',
    email: 'pedidos@example.com; compras@example.com',
    phone: '968 080 770'
  },
  'Hostelería El Roble': {
    idClient: 417,
    name: 'Hostelería El Roble',
    businessName: 'HOSTELERÍA EL ROBLE, S.L.',
    cif: 'B-29456789',
    email: 'compras@elroble.example',
    phone: '952 210 334'
  },
  'Distribuciones Marbella': {
    idClient: 398,
    name: 'Distribuciones Marbella',
    businessName: 'DISTRIBUCIONES MARBELLA, S.L.U.',
    cif: 'B-29873456',
    email: 'pedidos@dmarbella.example',
    phone: '951 448 902'
  },
  'Supermercados La Vega': {
    idClient: 312,
    name: 'Supermercados La Vega',
    businessName: 'SUPERMERCADOS LA VEGA, S.A.',
    cif: 'A-18056789',
    email: 'central@lavega.example',
    phone: '958 667 201'
  },
  'Bar Sin Datos': {
    idClient: 603,
    name: 'Bar Sin Datos',
    businessName: null,
    cif: null,
    email: null,
    phone: null
  },
  'Restaurante Puerto Azul': {
    idClient: 471,
    name: 'Restaurante Puerto Azul',
    businessName: 'PUERTO AZUL HOSTELERÍA, S.L.',
    cif: 'B-04012345',
    email: 'cocina@puertoazul.example',
    phone: '950 334 118'
  }
} satisfies Record<string, MockClient>

const PRODUCTS = {
  'AOVE-001': { name: 'Aceite de oliva virgen extra 1 L  ', reference: 'AOVE-001 ' },
  'JB-100': { name: 'Jamón ibérico de cebo loncheado', reference: 'JB-100' },
  'QMC-300': { name: 'Queso manchego curado 3 kg', reference: 'QMC-300' },
  'ANC-050': { name: 'Anchoas del Cantábrico 00', reference: 'ANC-050' },
  'AOV-500': { name: 'Aceite de oliva virgen extra 5 L', reference: 'AOV-500' }
} satisfies Record<string, { name: string; reference: string }>

const SEED: SeedRow[] = [
  {
    id: '1',
    incidentNumber: 'INC-2026-0048',
    clientName: 'Sabor Andaluz',
    daysAgo: 0,
    hour: 10,
    minute: 34,
    status: 'pending',
    productReference: 'AOVE-001',
    affectedUnits: 1,
    incidentReason: 'damaged_or_defective',
    description:
      'Al recibir el pedido, hemos detectado que una de las botellas de aceite de oliva estaba rota. El embalaje exterior presenta un golpe en una esquina y manchas de aceite en la parte inferior.\n\nAdjuntamos fotografías del producto y de la caja tal y como se recibió. Solicitamos la reposición de la unidad dañada.',
    photoCount: 2,
    deliveryNoteNumber: '58321'
  },
  {
    id: '2',
    incidentNumber: 'INC-2026-0047',
    clientName: 'Hostelería El Roble',
    daysAgo: 1,
    hour: 9,
    minute: 15,
    status: 'pending',
    productReference: 'JB-100',
    affectedUnits: 2.5,
    incidentReason: 'incorrect_quantity',
    description:
      'En el albarán figuran 2 unidades de jamón, pero solo ha llegado una. Faltan unidades respecto a lo servido.',
    photoCount: 0,
    deliveryNoteNumber: '58204'
  },
  {
    id: '3',
    incidentNumber: 'INC-2026-0046',
    clientName: 'Distribuciones Marbella',
    daysAgo: 2,
    hour: 12,
    minute: 40,
    status: 'in_progress',
    productReference: 'QMC-300',
    affectedUnits: 0.5,
    incidentReason: 'not_what_i_ordered',
    description:
      'Hemos recibido una cuña de queso de otro formato en lugar del queso curado de 3 kg solicitado.',
    photoCount: 0,
    deliveryNoteNumber: '58116'
  },
  {
    id: '4',
    incidentNumber: 'INC-2026-0045',
    clientName: 'Bar Sin Datos',
    daysAgo: 3,
    hour: 16,
    minute: 5,
    status: 'pending',
    productReference: 'ANC-050',
    affectedUnits: 3,
    incidentReason: 'product_has_not_arrived',
    description:
      'Las anchoas aparecen en el albarán, pero no llegaron en ninguna de las cajas de la entrega.',
    photoCount: 0,
    deliveryNoteNumber: '58047'
  },
  {
    id: '5',
    incidentNumber: 'INC-2026-0044',
    clientName: 'Supermercados La Vega',
    daysAgo: 5,
    hour: 11,
    minute: 20,
    status: 'closed',
    productReference: 'AOV-500',
    affectedUnits: 1,
    incidentReason: 'damaged_or_defective',
    description:
      'La garrafa de 5 L llegó golpeada en la base y con pérdida de aceite dentro de la caja.',
    photoCount: 2,
    deliveryNoteNumber: '57890'
  },
  {
    id: '6',
    incidentNumber: 'INC-2026-0043',
    clientName: 'Restaurante Puerto Azul',
    daysAgo: 7,
    hour: 18,
    minute: 45,
    status: 'rejected',
    productReference: 'QMC-300',
    affectedUnits: 2,
    incidentReason: 'incorrect_price',
    description:
      'El precio facturado no coincide con el precio acordado en el pedido. Revisar la tarifa aplicada.',
    photoCount: 0,
    deliveryNoteNumber: '57723'
  },
  {
    id: '7',
    incidentNumber: 'INC-2026-0042',
    clientName: 'Distribuciones Marbella',
    daysAgo: 9,
    hour: 8,
    minute: 55,
    status: 'closed',
    productReference: 'JB-100',
    affectedUnits: 1,
    incidentReason: 'incorrect_quantity',
    description:
      'El peso del loncheado está por debajo del indicado en el albarán. Faltan gramos en el lote.',
    photoCount: 0,
    deliveryNoteNumber: '57551'
  },
  {
    id: '8',
    incidentNumber: 'INC-2026-0041',
    clientName: 'Hostelería El Roble',
    daysAgo: 12,
    hour: 13,
    minute: 30,
    status: 'in_progress',
    productReference: 'AOVE-001',
    affectedUnits: 4,
    incidentReason: 'other_issue',
    description:
      'Dos botellas presentan el precinto del tapón deteriorado y no cierra correctamente. Adjunto foto del estado.',
    photoCount: 1,
    includeHeicPhoto: true,
    deliveryNoteNumber: '57389'
  },
  {
    id: '9',
    incidentNumber: 'INC-2026-0040',
    clientName: 'Supermercados La Vega',
    daysAgo: 15,
    hour: 10,
    minute: 10,
    status: 'pending',
    productReference: 'ANC-050',
    affectedUnits: 6,
    incidentReason: 'incorrect_quantity',
    description: 'Faltan 2 de las 6 unidades de anchoas servidas según albarán.',
    photoCount: 0,
    deliveryNoteNumber: '57132'
  },
  {
    id: '10',
    incidentNumber: 'INC-2026-0039',
    clientName: 'Sabor Andaluz',
    daysAgo: 18,
    hour: 17,
    minute: 25,
    status: 'rejected',
    productReference: 'AOV-500',
    affectedUnits: 1,
    incidentReason: 'product_has_not_arrived',
    description: 'El producto sigue sin aparecer en ninguna entrega posterior.',
    photoCount: 0,
    deliveryNoteNumber: '56908'
  },
  {
    id: '11',
    incidentNumber: 'INC-2026-0038',
    clientName: 'Restaurante Puerto Azul',
    daysAgo: 21,
    hour: 9,
    minute: 40,
    status: 'closed',
    productReference: 'AOVE-001',
    affectedUnits: 2,
    incidentReason: 'damaged_or_defective',
    description:
      'Dos botellas llegaron rotas dentro de la caja y el aceite se derramó sobre el resto del pedido.',
    photoCount: 2,
    deliveryNoteNumber: '56672'
  },
  {
    id: '12',
    incidentNumber: 'INC-2026-0037',
    clientName: 'Distribuciones Marbella',
    daysAgo: 26,
    hour: 14,
    minute: 15,
    status: 'in_progress',
    productReference: 'QMC-300',
    affectedUnits: 1,
    incidentReason: 'other_issue',
    description:
      'El etiquetado del queso llega deteriorado y no se lee bien la fecha de consumo preferente.',
    photoCount: 1,
    deliveryNoteNumber: '56415'
  },
  {
    id: '13',
    incidentNumber: 'INC-2026-0036',
    clientName: 'Hostelería El Roble',
    daysAgo: 32,
    hour: 11,
    minute: 50,
    status: 'rejected',
    productReference: 'JB-100',
    affectedUnits: 3,
    incidentReason: 'not_what_i_ordered',
    description:
      'Esperábamos jamón loncheado y recibimos piezas enteras. No es el formato del pedido.',
    photoCount: 0,
    deliveryNoteNumber: '56138'
  },
  {
    id: '14',
    incidentNumber: 'INC-2026-0035',
    clientName: 'Supermercados La Vega',
    daysAgo: 40,
    hour: 16,
    minute: 35,
    status: 'closed',
    productReference: 'ANC-050',
    affectedUnits: 2,
    incidentReason: 'incorrect_price',
    description: 'Se aplicó un precio superior al pactado en el pedido de anchoas.',
    photoCount: 0,
    deliveryNoteNumber: '55847'
  }
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Fotos reutilizadas de public/: producto-dañado.jpg y estado-embalaje.jpg
const buildPhotos = (count: number, includeHeicPhoto = false): IncidentPhotoDto[] => {
  const photos: IncidentPhotoDto[] = [
    {
      id: '1',
      url: '/incidencia_1.jpg',
      filename: 'producto-dañado.jpg',
      sizeBytes: 1843200
    },
    {
      id: '2',
      url: '/incidencia_2.jpg',
      filename: 'estado-embalaje.jpg',
      sizeBytes: 1228800
    }
  ]

  const result = photos.slice(0, count)

  // URL que no carga, para reproducir la alternativa de las fotos HEIC
  if (includeHeicPhoto) {
    result.push({
      id: '3',
      url: '/incidencia_heic_no_disponible.heic',
      filename: 'IMG_0001.HEIC',
      sizeBytes: 2457600
    })
  }

  return result.map((photo, index) => ({ ...photo, id: String(index + 1) }))
}

// Fechas relativas a hoy para que la semilla siempre tenga datos recientes.
// Hora local fija por fila; el orden del listado es por fecha descendente.
const buildCreatedAt = ({ daysAgo, hour, minute }: SeedRow): Date => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(hour, minute, 0, 0)
  return date
}

const OTHER_MANAGER: MockAuthor = { id: 'mock-other-manager', name: 'Marta Gestora Ruiz' }

const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * 60 * 1000)

// Incidencia 1: tres comentarios (propio, ajeno y editado). Incidencia 3: uno ajeno. El resto, vacío.
const buildComments = (incidentId: string): MockComment[] => {
  if (incidentId === '1') {
    return [
      {
        id: 'c-1-3',
        text: 'Ya está tramitada la devolución.',
        createdAt: minutesAgo(20),
        updatedAt: null,
        author: 'me'
      },
      {
        id: 'c-1-2',
        text: 'Hablamos con el cliente para avisarle de que ya está en marcha la devolución.\nQuedamos en confirmarle la fecha de recogida.',
        createdAt: minutesAgo(90),
        updatedAt: minutesAgo(60),
        author: OTHER_MANAGER
      },
      {
        id: 'c-1-1',
        text: 'Pendiente de revisar las fotos con el almacén.',
        createdAt: minutesAgo(240),
        updatedAt: null,
        author: OTHER_MANAGER
      }
    ]
  }

  if (incidentId === '3') {
    return [
      {
        id: 'c-3-1',
        text: 'Cliente avisado por teléfono.',
        createdAt: minutesAgo(300),
        updatedAt: null,
        author: OTHER_MANAGER
      }
    ]
  }

  return []
}

const incidents: MockIncident[] = SEED.map((row) => ({
  id: row.id,
  incidentNumber: row.incidentNumber,
  client: CLIENTS[row.clientName],
  createdAt: buildCreatedAt(row),
  status: row.status,
  deliveryNoteSeries: 'PS26',
  deliveryNoteNumber: row.deliveryNoteNumber,
  product: {
    ...PRODUCTS[row.productReference],
    affectedUnits: row.affectedUnits
  },
  incidentReason: row.incidentReason,
  description: row.description,
  photos: buildPhotos(row.photoCount, row.includeHeicPhoto),
  comments: buildComments(row.id)
}))

const toIncidentDto = (incident: MockIncident): IncidentDto => {
  return {
    id: incident.id,
    incidentNumber: incident.incidentNumber,
    createdAt: incident.createdAt.toISOString(),
    status: incident.status,
    client: { ...incident.client }
  }
}

const toCommentDto = (comment: MockComment, currentUser: MockAuthor): IncidentCommentDto => {
  return {
    id: comment.id,
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt?.toISOString() ?? null,
    author: comment.author === 'me' ? { ...currentUser } : { ...comment.author }
  }
}

const toIncidentDetailDto = (
  incident: MockIncident,
  currentUser: MockAuthor
): IncidentDetailDto => {
  return {
    id: incident.id,
    incidentNumber: incident.incidentNumber,
    deliveryNoteSeries: incident.deliveryNoteSeries,
    deliveryNoteNumber: incident.deliveryNoteNumber,
    createdAt: incident.createdAt.toISOString(),
    status: incident.status,
    product: { ...incident.product },
    incidentReason: incident.incidentReason,
    description: incident.description,
    photos: incident.photos.map((photo) => ({ ...photo })),
    comments: [...incident.comments]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((comment) => toCommentDto(comment, currentUser)),
    client: { ...incident.client }
  }
}

const createIncidentError = (
  statusCode: number,
  errorCode: string,
  path: string,
  method: string,
  message: string
) => {
  return createError({
    statusCode,
    statusMessage: message,
    data: {
      statusCode,
      timestamp: new Date().toISOString(),
      path,
      method,
      message,
      errorCode
    }
  })
}

const findIncident = (id: string, path: string, method: string): MockIncident => {
  const incident = incidents.find((item) => item.id === id)

  if (!incident) {
    throw createIncidentError(404, 'INCIDENT_NOT_FOUND', path, method, 'Incident not found')
  }

  return incident
}

const findOwnComment = (
  incident: MockIncident,
  commentId: string,
  currentUser: MockAuthor,
  path: string,
  method: string
): MockComment => {
  const comment = incident.comments.find((item) => item.id === commentId)

  if (!comment) {
    throw createIncidentError(
      404,
      'INCIDENT_COMMENT_NOT_FOUND',
      path,
      method,
      'Incident comment not found'
    )
  }

  if (comment.author !== 'me' && comment.author.id !== currentUser.id) {
    throw createIncidentError(403, 'error.nyv.common.forbidden', path, method, 'Forbidden')
  }

  return comment
}

const validateCommentText = (text: string | undefined, path: string, method: string): string => {
  const trimmed = text?.trim() ?? ''

  if (!trimmed || trimmed.length > CLAIM_LIMITS.maxCommentLength) {
    throw createIncidentError(
      400,
      'INCIDENT_COMMENT_INVALID',
      path,
      method,
      'Invalid incident comment'
    )
  }

  return trimmed
}

export const incidentMock = {
  getIncidents: async (query: IncidentsQuery = {}): Promise<IncidentsDto> => {
    await wait(MOCK_DELAY_MS)

    const page = query.page && query.page > 0 ? query.page : 1
    const limit = query.limit && query.limit > 0 ? query.limit : 10
    const client = query.client?.trim().toLowerCase()
    const status = query.status

    const filtered = incidents
      .filter((incident) => {
        if (client) {
          const matchesClient =
            String(incident.client.idClient).includes(client) ||
            incident.client.name?.toLowerCase().includes(client) ||
            incident.client.businessName?.toLowerCase().includes(client) ||
            incident.client.cif?.toLowerCase().includes(client)
          if (!matchesClient) return false
        }

        if (status && incident.status !== status) return false

        return true
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

    const start = (page - 1) * limit

    return {
      pagination: {
        total: filtered.length,
        page,
        limit
      },
      items: filtered.slice(start, start + limit).map((incident) => toIncidentDto(incident))
    }
  },

  getIncidentById: async (id: string, currentUser: MockAuthor): Promise<IncidentDetailDto> => {
    await wait(MOCK_DELAY_MS)

    const incident = incidents.find((item) => item.id === id)

    if (!incident) {
      throw createIncidentError(
        404,
        'INCIDENT_NOT_FOUND',
        `${INCIDENTS_PATH}/${id}`,
        'GET',
        'Incident not found'
      )
    }

    return toIncidentDetailDto(incident, currentUser)
  },

  updateIncidentStatus: async (
    id: string,
    command: UpdateIncidentStatusCommand,
    currentUser: MockAuthor
  ): Promise<IncidentDetailDto> => {
    await wait(MOCK_DELAY_MS)

    if (!VALID_STATUSES.includes(command.status)) {
      throw createIncidentError(
        400,
        'INCIDENT_INVALID_STATUS',
        `${INCIDENTS_PATH}/${id}/status`,
        'PUT',
        'Invalid incident status'
      )
    }

    const incident = incidents.find((item) => item.id === id)

    if (!incident) {
      throw createIncidentError(
        404,
        'INCIDENT_NOT_FOUND',
        `${INCIDENTS_PATH}/${id}/status`,
        'PUT',
        'Incident not found'
      )
    }

    incident.status = command.status

    return toIncidentDetailDto(incident, currentUser)
  },

  createIncidentComment: async (
    id: string,
    command: CreateIncidentCommentCommand,
    currentUser: MockAuthor
  ): Promise<IncidentDetailDto> => {
    await wait(MOCK_DELAY_MS)

    const path = `${INCIDENTS_PATH}/${id}/comments`
    const incident = findIncident(id, path, 'POST')
    const text = validateCommentText(command.text, path, 'POST')

    incident.comments.push({
      id: `c-${id}-${Date.now()}`,
      text,
      createdAt: new Date(),
      updatedAt: null,
      author: currentUser
    })

    return toIncidentDetailDto(incident, currentUser)
  },

  updateIncidentComment: async (
    id: string,
    commentId: string,
    command: UpdateIncidentCommentCommand,
    currentUser: MockAuthor
  ): Promise<IncidentDetailDto> => {
    await wait(MOCK_DELAY_MS)

    const path = `${INCIDENTS_PATH}/${id}/comments/${commentId}`
    const incident = findIncident(id, path, 'PUT')
    const comment = findOwnComment(incident, commentId, currentUser, path, 'PUT')
    const text = validateCommentText(command.text, path, 'PUT')

    comment.text = text
    comment.updatedAt = new Date()

    return toIncidentDetailDto(incident, currentUser)
  },

  deleteIncidentComment: async (
    id: string,
    commentId: string,
    currentUser: MockAuthor
  ): Promise<IncidentDetailDto> => {
    await wait(MOCK_DELAY_MS)

    const path = `${INCIDENTS_PATH}/${id}/comments/${commentId}`
    const incident = findIncident(id, path, 'DELETE')
    const comment = findOwnComment(incident, commentId, currentUser, path, 'DELETE')

    incident.comments = incident.comments.filter((item) => item !== comment)

    return toIncidentDetailDto(incident, currentUser)
  }
}
