import type { Session } from "~/modules/auth/domain/Session"

export default defineEventHandler(async (event) => {
  const session = await readBody<Session>(event)

  await setUserSession(event, {
    user: session.user,
    tokens: session.tokens,
    loggedInAt: Date.now()
  })

  return {
    success: true,
  }
})
