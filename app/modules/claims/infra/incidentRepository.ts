import { buildIncident, buildIncidentDetail, type IncidentDetail } from '../domain'
import type { IncidentsDto, IncidentDetailDto } from './dto'
import type { IncidentsQuery } from './queries/IncidentsQuery'
import type { UpdateIncidentStatusCommand } from './command/UpdateIncidentStatusCommand'
import { CLAIMS_API_PATHS } from './claimsApiPaths'
import { incidentMock } from './mock/incidentMock'

export const incidentRepository = () => {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  const useMocks = config.public.useClaimMocks

  const getIncidents = async (query: IncidentsQuery) => {
    const response = useMocks
      ? await incidentMock.getIncidents(query)
      : await $api<IncidentsDto>(CLAIMS_API_PATHS.incidents, {
          method: 'GET',
          query
        })

    return {
      incidents: response.items.map((incident) => buildIncident(incident)),
      pagination: response.pagination
    }
  }

  const getIncidentById = async (id: string): Promise<IncidentDetail> => {
    const response = useMocks
      ? await incidentMock.getIncidentById(id)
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
      ? await incidentMock.updateIncidentStatus(id, command)
      : await $api<IncidentDetailDto>(CLAIMS_API_PATHS.incidentStatus(id), {
          method: 'PUT',
          body: command
        })

    return buildIncidentDetail(response)
  }

  return {
    getIncidents,
    getIncidentById,
    updateIncidentStatus
  }
}
