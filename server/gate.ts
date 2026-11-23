// Who may use the paid API routes (AI tidy/import/receipts, Kroger prices).
//
// With accounts on (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY set), callers must be signed in.
// ALLOWED_EMAILS (comma-separated) narrows that to just those people, so a stranger who signs in
// with their own Google account gets the free parts of the app but can't spend your AI credits.
// Without accounts, the older IMPORT_PASSCODE check in each route still applies.

const cache = new Map<string, { email: string; until: number }>()

async function emailFor(token: string): Promise<string | null> {
  const hit = cache.get(token)
  if (hit && hit.until > Date.now()) return hit.email
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key!, Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) return null
  const user = (await res.json()) as { email?: string }
  const email = (user.email ?? '').toLowerCase()
  cache.set(token, { email, until: Date.now() + 5 * 60_000 })
  return email
}

/** Returns null when the caller may go ahead, or the response to send back. */
export async function checkCaller(authorization: string | null | undefined): Promise<{ status: number; json: unknown } | null> {
  if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) return null
  const token = authorization?.replace(/^Bearer\s+/i, '').trim()
  if (!token) return { status: 401, json: { error: 'Please sign in first.' } }
  let email: string | null
  try {
    email = await emailFor(token)
  } catch {
    return { status: 503, json: { error: 'Couldn’t check your sign-in just now. Try again.' } }
  }
  if (email === null) return { status: 401, json: { error: 'Your sign-in expired. Reload the app.' } }
  const allowed = (process.env.ALLOWED_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  if (allowed.length && !allowed.includes(email)) {
    return { status: 403, json: { error: 'The AI and store-price tools are turned off for this account.' } }
  }
  return null
}

/** Accounts on: the sign-in check replaces the passcode. */
export const passcodeRequired = () =>
  process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY ? undefined : process.env.IMPORT_PASSCODE
