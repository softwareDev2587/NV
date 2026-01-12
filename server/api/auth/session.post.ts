export default defineEventHandler(async (event) => {
  const { user, accessToken, refreshToken } = await readBody<{
    user: any
    accessToken: string
    refreshToken: string
  }>(event)

  // This endpoint receives the auth data from the client after external backend login
  // and sets it in the nuxt-auth-utils session
  await setUserSession(event, {
    user,
    accessToken,
    refreshToken,
    loggedInAt: Date.now()
  })

  return {
    success: true
  }
})
