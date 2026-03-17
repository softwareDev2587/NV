export const MAPS_API_PATHS = Object.freeze({
  NEARBY: '/prospecting-maps/nearby',
  PLACE_DETAIL: '/prospecting-maps/place',
  PLACE_COMMERCIAL: '/prospecting-maps/place',
  COMMERCIALS: '/users/commercials',
  BLACKLIST: '/prospecting-maps/places/blacklist',
  BLACKLIST_GLOBAL: '/prospecting-maps/places/blacklist/global',
  PLACE_BLACKLIST: (id: string) => `/prospecting-maps/place/${id}/blacklist`,
  PLACE_BLACKLIST_GLOBAL: (id: string) => `/prospecting-maps/place/${id}/blacklist/global`,
  CLIENT_PLACE: (clientId: string) => `/prospecting-maps/clients/${clientId}/place`
})
