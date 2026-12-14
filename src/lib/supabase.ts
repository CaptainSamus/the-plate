import { createClient } from '@supabase/supabase-js'
import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState } from 'react'

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * The Supabase client, or null when the app runs without accounts
 * (no VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY): then everything stays on this device.
 */
export const supabase = URL_ && KEY
  ? createClient(URL_, KEY, {
      // PKCE puts the sign-in code in ?code=, which leaves the #/route hash alone.
      auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
    })
  : null

export const accountsEnabled = !!supabase

export async function signInWithGoogle() {
  if (!supabase) return
  const redirectTo = location.origin + location.pathname
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, queryParams: { prompt: 'select_account' } },
  })
  if (error) throw error
}

let explicitSignOut = false
const OFFLINE_KEY = 'plate:offline-mode'

export async function signOut() {
  explicitSignOut = true
  try { localStorage.removeItem(OFFLINE_KEY) } catch { /* ignore */ }
  await supabase?.auth.signOut().catch(() => undefined)
}

export function readOfflineMode(): boolean {
  try { return localStorage.getItem(OFFLINE_KEY) === '1' } catch { return false }
}

/** Headers for our own /api routes: proves who is asking, so strangers can't spend the API credits. */
export async function apiHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...extra }
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    if (data.session) headers.Authorization = 'Bearer ' + data.session.access_token
  }
  return headers
}

export interface Auth {
  /** True until we know whether someone is signed in. */
  checking: boolean
  user: User | null
  /** True when the user chose to keep using the app offline (e.g. while Supabase is paused/unreachable). */
  offline: boolean
  enterOffline: () => void
}

export const AuthCtx = createContext<Auth>({ checking: false, user: null, offline: false, enterOffline: () => {} })
export const useAuth = () => useContext(AuthCtx)

/** Reads any cached Supabase user from localStorage so returning users don't block on a slow token refresh. */
function readCachedUser(): User | null {
  if (!URL_) return null
  try {
    const ref = new URL(URL_).hostname.split('.')[0]
    const raw = localStorage.getItem(`sb-${ref}-auth-token`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { user?: User }
    return parsed?.user?.id ? parsed.user : null
  } catch {
    return null
  }
}

export function useAuthState(): Auth {
  const [offline, setOffline] = useState<boolean>(() => readOfflineMode())
  const [state, setState] = useState<{ checking: boolean; user: User | null }>(() => {
    if (!accountsEnabled) return { checking: false, user: null }
    // If returning from Google OAuth (?code=), wait for PKCE exchange.
    if (new URLSearchParams(location.search).has('code')) return { checking: true, user: null }
    const cached = readCachedUser()
    return cached ? { checking: false, user: cached } : { checking: true, user: null }
  })

  const enterOffline = () => {
    try { localStorage.setItem(OFFLINE_KEY, '1') } catch { /* ignore */ }
    setOffline(true)
  }

  useEffect(() => {
    if (!supabase) return
    let settled = false
    const applySession = (s: Session | null, allowSignOut: boolean) => {
      settled = true
      if (s?.user) {
        try { localStorage.removeItem(OFFLINE_KEY) } catch { /* ignore */ }
        setOffline(false)
        setState((prev) => (prev.user?.id === s.user.id && !prev.checking ? prev : { checking: false, user: s.user }))
        return
      }
      // Don't kick a cached user out to the Sign In screen if Supabase is unreachable / paused.
      setState((prev) => {
        if (prev.user && !allowSignOut) return { checking: false, user: prev.user }
        return { checking: false, user: null }
      })
    }
    // Never hang indefinitely on "Opening your book…" if Supabase is slow or offline.
    const timer = window.setTimeout(() => {
      if (!settled) setState((prev) => (prev.checking ? { ...prev, checking: false } : prev))
    }, 3000)
    supabase.auth
      .getSession()
      .then(({ data }) => {
        applySession(data.session, false)
        // Tidy the ?code=… left behind by the Google redirect.
        if (new URLSearchParams(location.search).has('code')) history.replaceState(null, '', location.pathname + location.hash)
      })
      .catch(() => {
        if (!settled) setState((prev) => (prev.checking ? { ...prev, checking: false } : prev))
      })
      .finally(() => window.clearTimeout(timer))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      const signedOut = event === 'SIGNED_OUT' && explicitSignOut
      if (signedOut) explicitSignOut = false
      applySession(s, signedOut)
    })
    return () => {
      window.clearTimeout(timer)
      data.subscription.unsubscribe()
    }
  }, [])
  return { ...state, offline, enterOffline }
}
