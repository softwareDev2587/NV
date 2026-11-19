import { buildIncidentDetail, buildIncidents, type IncidentDetail, type Incidents } from '../domain'
import type { IncidentsDto, IncidentDetailDto } from './dto'
import type { IncidentsQuery } from './queries/IncidentsQuery'
import type { UpdateIncidentStatusCommand } from './command/UpdateIncidentStatusCommand'
import type { CreateIncidentCommentCommand } from './command/CreateIncidentCommentCommand'
import type { UpdateIncidentCommentCommand } from './command/UpdateIncidentCommentCommand'
import { CLAIMS_API_PATHS } from './claimsApiPaths'

export const incidentRepository = () => {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  const useMocks = config.public.useClaimMocks
  // Import dinámico: el mock solo entra en el bundle como chunk aparte y se carga con el flag activo
  const loadMock = async () => (await import('./mock/incidentMock')).incidentMock
  const { user } = useUserSession()

  // Con mocks no hay token: el autor sale del usuario de sesión
  const mockAuthor = () => ({
    id: user.value?.id ?? 'mock-user',
    name: user.value?.fullName ?? 'Usuario'
  })

  const getIncidents = async (query: IncidentsQuery): Promise<Incidents> => {
    const response = useMocks
      ? await (await loadMock()).getIncidents(query)
      : await $api<IncidentsDto>(CLAIMS_API_PATHS.incidents, {
          method: 'GET',
          query
        })

    return buildIncidents(response)
  }

  const getIncidentById = async (id: string): Promise<IncidentDetail> => {
    const response = useMocks
      ? await (await loadMock()).getIncidentById(id, mockAuthor())
      : await $api<IncidentDetailDto>(CLAIMS_API_PATHS.incidentById(id), {
          method: 'GET'
        })

    return buildIncidentDetail(response)
  }

  const updateIncidentStatus = async (
    id: string,
    command: UpdateIncidentStatusCommand
  ): Promise<IncidentDetail> => {
    const response = useMocks
      ? await (await loadMock()).updateIncidentStatus(id, command, mockAuthor())
      : await $api<IncidentDetailDto>(CLAIMS_API_PATHS.incidentStatus(id), {
          method: 'PUT',
          body: command
        })

    return buildIncidentDetail(response)
  }

  const createIncidentComment = async (
    id: string,
    command: CreateIncidentCommentCommand
  ): Promise<IncidentDetail> => {
    const response = useMocks
      ? await (await loadMock()).createIncidentComment(id, command, mockAuthor())
      : await $api<IncidentDetailDto>(CLAIMS_API_PATHS.incidentComments(id), {
          method: 'POST',
          body: command
        })

    return buildIncidentDetail(response)
  }

  const updateIncidentComment = async (
    id: string,
    commentId: string,
    command: UpdateIncidentCommentCommand
  ): Promise<IncidentDetail> => {
    const response = useMocks
      ? await (await loadMock()).updateIncidentComment(id, commentId, command, mockAuthor())
      : await $api<IncidentDetailDto>(CLAIMS_API_PATHS.incidentComment(id, commentId), {
          method: 'PUT',
          body: command
        })

    return buildIncidentDetail(response)
  }

  const deleteIncidentComment = async (id: string, commentId: string): Promise<IncidentDetail> => {
    const response = useMocks
      ? await (await loadMock()).deleteIncidentComment(id, commentId, mockAuthor())
      : await $api<IncidentDetailDto>(CLAIMS_API_PATHS.incidentComment(id, commentId), {
          method: 'DELETE'
        })

    return buildIncidentDetail(response)
  }

  return {
    getIncidents,
    getIncidentById,
    updateIncidentStatus,
    createIncidentComment,
    updateIncidentComment,
    deleteIncidentComment
  }
}
