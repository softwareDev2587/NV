import { z } from 'zod'
import { buildSession } from '~/modules/auth/domain/Session'
import { AUTH_API_PATHS } from '~/modules/auth/infra/authApiPaths'
import type { SessionDto } from '~/modules/auth/infra/dto'

// Mismo contrato que LoginCommand: el backend recibe el email en `username`
const bodySchema = z.object({
  username: z.email().max(200),
  password: z.string().min(1).max(200)
})

export default defineEventHandler(async (event) => {
  const parsed = bodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'Invalid credentials format' })
  }

  const config = useRuntimeConfig(event)

  let response: SessionDto
  try {
    response = await $fetch<SessionDto>(
      `${config.public.apiBase.replace(/\/+$/, '')}${AUTH_API_PATHS.login}`,
      { method: 'POST', body: parsed.data }
    )
  } catch (error) {
    // Solo se reenvía el statusCode y el errorCode, para que useAuth muestre su toast
    const { statusCode, data } = error as { statusCode?: number; data?: { errorCode?: string } }
    throw createError({
      statusCode: statusCode ?? 502,
      message: 'Unable to log in',
      data: { errorCode: data?.errorCode }
    })
  }

  const session = buildSession(response)

  // El refreshToken va a `secure`: el navegador nunca lo recibe
  await replaceUserSession(event, {
    user: session.user,
    tokens: { accessToken: session.tokens.accessToken },
    secure: { refreshToken: session.tokens.refreshToken },
    loggedInAt: Date.now()
  })

  return { success: true }
})
