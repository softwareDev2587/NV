export default defineEventHandler(async (event) => {
  const { email, password } = await readBody<{ email: string; password: string }>(event)

  // For now, mock authentication - accept any email/password with min 6 chars
  if (!email || !password || password.length < 6) {
    throw createError({
      statusCode: 401,
      message: 'Invalid credentials'
    })
  }

  // Mock user data - replace with actual user from your API
  const user = {
    id: '1',
    email: email,
    name: email.split('@')[0]
  }

  // Mock JWT tokens - replace with tokens from your API
  const accessToken = `mock-access-token-${Date.now()}`
  const refreshToken = `mock-refresh-token-${Date.now()}`

  // Set user session using nuxt-auth-utils
  await setUserSession(event, {
    user,
    accessToken,
    refreshToken,
    loggedInAt: Date.now()
  })

  return {
    user,
    accessToken,
    refreshToken
  }
})
