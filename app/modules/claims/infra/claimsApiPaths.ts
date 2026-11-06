export const CLAIMS_API_PATHS = Object.freeze({
  verifyDeliveryNote: '/claims/delivery-notes/verify',
  claimReasons: '/claims/claim-reasons',
  submit: '/claims',
  incidents: '/claims/incidents',
  incidentById: (id: string) => `/claims/incidents/${id}`,
  incidentStatus: (id: string) => `/claims/incidents/${id}/status`,
  incidentComments: (id: string) => `/claims/incidents/${id}/comments`,
  incidentComment: (id: string, commentId: string) =>
    `/claims/incidents/${id}/comments/${commentId}`
})
