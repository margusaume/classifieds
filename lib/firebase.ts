import 'server-only'
import { createRemoteJWKSet, jwtVerify } from 'jose'

/** Firebase web config. These values are public by design (they ship to every browser);
 *  they are read at runtime so the build does not depend on them. */
export function firebaseConfig() {
  const apiKey = process.env.FIREBASE_API_KEY
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN
  const projectId = process.env.FIREBASE_PROJECT_ID
  return apiKey && authDomain && projectId ? { apiKey, authDomain, projectId } : null
}

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
)

export type FirebaseClaims = { uid: string; email?: string; emailVerified: boolean; name?: string; picture?: string }

/** Verifies a Firebase ID token (signature, issuer, audience, expiry) with Google's public keys. */
export async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseClaims> {
  const projectId = process.env.FIREBASE_PROJECT_ID
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID not set')
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    algorithms: ['RS256'],
  })
  if (!payload.sub) throw new Error('no sub')
  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email.toLowerCase() : undefined,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : undefined,
    picture: typeof payload.picture === 'string' ? payload.picture : undefined,
  }
}
