import type { Session } from "~/modules/auth/domain/Session"

export default defineEventHandler(async (event) => {
  const { user, tokens } = await readBody<Session>(event)

  await setUserSession(event, {
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    loggedInAt: Date.now()
  })

  return {
    success: true,
  }
})
