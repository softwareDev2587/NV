export const CLAIMS_API_PATHS = Object.freeze({
  verifyDeliveryNote: '/claims/delivery-notes/verify',
  claimReasons: '/claims/claim-reasons',
  submit: '/claims',
  incidents: '/claims/incidents',
  incidentById: (id: string) => `/claims/incidents/${id}`,
  incidentStatus: (id: string) => `/claims/incidents/${id}/status`
})
