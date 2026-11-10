export const CLAIM_LIMITS = Object.freeze({
  maxItems: 100,
  maxDescriptionLength: 2000,
  // Comentario interno de una incidencia
  maxCommentLength: 1000,
  maxPhotoSizeBytes: 10 * 1024 * 1024,
  maxPhotosPerProduct: 3,
  maxPhotosPerClaim: 20,
  maxTotalPhotoSizeBytes: 100 * 1024 * 1024,
  acceptedPhotoTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
  acceptAttribute: 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'
})

const HEIC_EXTENSION = /\.(heic|heif)$/i

export const isAcceptedClaimPhoto = (file: File): boolean =>
  CLAIM_LIMITS.acceptedPhotoTypes.includes(file.type) || HEIC_EXTENSION.test(file.name)
