export type Error = {
  statusCode: number
  timestamp: string
  path: string
  method: string
  message: string | string[]
  errorCode: string
  errors?: Record<string, string[]>
}
