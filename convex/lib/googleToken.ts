// Checks a Google Sign-In token. The browser hands it over, so it could come from anyone:
// nothing in it counts until the signature, the issuer, the audience and the dates are right.
//
// The audience matters most. Without that check, a real Google token made for any other site
// would sign its owner in here. It is also what ties sign-in to this site's own addresses:
// Google only gives out tokens for our client id on the origins listed in Google Cloud.

const GOOGLE_KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com']
// Allowed gap between Google's clock and ours, in seconds
const CLOCK_SKEW = 60

export type GoogleIdentity = { sub: string, email: string, name?: string }
export type GoogleResult = { ok: true, identity: GoogleIdentity } | { ok: false, error: string }

const fail = (error: string): GoogleResult => ({ ok: false, error })

function toBytes (base64url: string) {
  const binary = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'))

  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

const toJson = (base64url: string) => JSON.parse(new TextDecoder().decode(toBytes(base64url)))

export async function verifyGoogleToken (token: string, clientId: string | undefined, fetchKeys: (url: string) => Promise<Pick<Response, 'ok' | 'json'>> = fetch): Promise<GoogleResult> {
  if (!clientId) return fail('Sign-in isn\'t set up on this site yet.')

  const parts = token.length > 5000 ? [] : token.split('.')

  if (parts.length !== 3) return fail('Google\'s answer couldn\'t be read.')

  const [head, body, signature] = parts
  let header: any, claims: any

  try {
    header = toJson(head)
    claims = toJson(body)
  } catch {
    return fail('Google\'s answer couldn\'t be read.')
  }

  // Named here instead of trusting the token to choose, so "none" and HMAC tokens are refused
  if (header?.alg !== 'RS256') return fail('Google\'s answer couldn\'t be read.')
  if (claims?.aud !== clientId) return fail('That sign-in was meant for another site.')

  let isSigned = false

  try {
    const response = await fetchKeys(GOOGLE_KEYS_URL)

    if (!response.ok) return fail('Couldn\'t reach Google. Try again.')

    const jwk = (await response.json()).keys?.find((key: { kid: string }) => key.kid === header.kid)

    if (!jwk) return fail('Google\'s signature wasn\'t recognised. Try again.')

    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, algorithm, false, ['verify'])

    isSigned = await crypto.subtle.verify(algorithm.name, key, toBytes(signature), new TextEncoder().encode(`${head}.${body}`))
  } catch {
    return fail('Couldn\'t check the sign-in with Google. Try again.')
  }

  if (!isSigned || !ISSUERS.includes(claims.iss)) return fail('That sign-in didn\'t come from Google.')

  const now = Date.now() / 1000

  if (typeof claims.exp !== 'number' || claims.exp + CLOCK_SKEW < now) return fail('That sign-in expired. Try again.')
  if (typeof claims.iat === 'number' && claims.iat - CLOCK_SKEW > now) return fail('That sign-in isn\'t valid yet. Check your clock.')
  if (!claims.sub || !claims.email || String(claims.email_verified) !== 'true') return fail('That Google account has no confirmed email address.')

  return { ok: true, identity: { sub: String(claims.sub), email: String(claims.email).toLowerCase(), name: claims.given_name || claims.name || undefined } }
}
