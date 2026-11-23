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

export async function signOut() {
  await supabase?.auth.signOut()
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
}

export const AuthCtx = createContext<Auth>({ checking: false, user: null })
export const useAuth = () => useContext(AuthCtx)

export function useAuthState(): Auth {
  const [state, setState] = useState<Auth>({ checking: accountsEnabled, user: null })
  useEffect(() => {
    if (!supabase) return
    const apply = (s: Session | null) => setState({ checking: false, user: s?.user ?? null })
    supabase.auth.getSession().then(({ data }) => {
      apply(data.session)
      // Tidy the ?code=… left behind by the Google redirect.
      if (new URLSearchParams(location.search).has('code')) history.replaceState(null, '', location.pathname + location.hash)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      // Ignore token refreshes for the same person so the app doesn't remount.
      setState((prev) => (prev.user?.id === s?.user?.id && !prev.checking ? prev : { checking: false, user: s?.user ?? null }))
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return state
}
