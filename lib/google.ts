import 'server-only'

export const googleConfigured = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
export const googleRedirectUri = (origin: string) => `${origin}/api/auth/google/callback`
