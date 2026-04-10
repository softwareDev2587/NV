export const COMMERCIAL_MANAGEMENT_API_PATHS = Object.freeze({
  placesAssigned: '/commercial-management/places/assigned',
  placeStatuses: '/commercial-management/place-statuses',
  placeInteractions: (placeId: string) => `/commercial-management/places/${placeId}/interactions`,
  placeStatus: (placeId: string) => `/commercial-management/places/${placeId}/status`
})
