export type AnalyzeMenuCommand = {
  // base64 sin prefijo data:, de 1 a 6 imágenes
  images: { mediaType: 'image/jpeg'; data: string }[]
}
