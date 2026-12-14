import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StoreProvider, useStore } from './store'
import { UICtx, useRoute } from './ui'
import type { UI } from './ui'
import type { Draft, Idea, Page } from './types'
import { EntrySheet } from './components/EntrySheet'
import { Today } from './screens/Today'
import { Book, BookPage } from './screens/Book'
import { Menus } from './screens/Menus'
import { Settings } from './screens/Settings'
import { Prices } from './screens/Prices'
import { Bowls } from './screens/Bowls'
import { BudgetRecipePage, BudgetRecipes } from './screens/Budget'
import { IdeaPage, IdeaSheet, Ideas, SHARE_KEY } from './screens/Ideas'
import { firstUrl } from './lib/importer'
import { dayOfYear, todayISO } from './lib/nutrition'
import { IconBook, IconClip, IconGear, IconList, IconMoon, IconRecipes, IconSettings, IconSun, IconToday } from './components/icons'
import { useTheme } from './lib/theme'
import { AuthCtx, accountsEnabled, useAuth, useAuthState } from './lib/supabase'
import { SignIn } from './screens/SignIn'

type SheetState =
  | { kind: 'meal'; draft: Draft }
  | { kind: 'page'; draft: Partial<Page> }
  | { kind: 'idea'; draft: Partial<Idea> }
  | null

const NAV = [
  { id: 'today', label: 'Today', icon: <IconToday /> },
  { id: 'recipes', label: 'Recipes', icon: <IconRecipes /> },
  { id: 'book', label: 'Book', icon: <IconBook /> },
  { id: 'ideas', label: 'Clippings', icon: <IconClip /> },
  { id: 'bowls', label: 'Bowls', icon: null },
  { id: 'menus', label: 'Lean List', icon: <IconList /> },
  { id: 'prices', label: 'Prices', icon: null },
  { id: 'settings', label: 'Settings', icon: <IconSettings /> },
]
// Phone tab bar: Today, Recipes, +, Book, Clippings, Lean List.
// Settings moves to the header; Bowls & My Prices are linked from Today / Clippings.
const TABS = NAV.filter((n) => n.id !== 'settings' && n.id !== 'prices' && n.id !== 'bowls')

/** Android "Share to The Plate": the link arrives as ?share_url / ?share_text. */
function captureSharedLink() {
  const params = new URLSearchParams(location.search)
  const link = firstUrl(params.get('share_url')) ?? firstUrl(params.get('share_text')) ?? firstUrl(params.get('share_title'))
  if (!params.has('share_url') && !params.has('share_text') && !params.has('share_title')) return
  history.replaceState(null, '', location.pathname + '#/ideas')
  if (link) {
    try {
      sessionStorage.setItem(SHARE_KEY, link)
    } catch {
      /* private mode: the user can paste it instead */
    }
  }
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/** Your Google photo (or initial) and first name in the header; opens your account in Settings. */
function MeChip() {
  const { user } = useAuth()
  const { sync } = useStore()
  if (!user) return null
  const full = (user.user_metadata?.full_name as string | undefined) ?? user.email ?? 'You'
  const first = full.split(/[\s@]/)[0]
  const photo = user.user_metadata?.avatar_url as string | undefined
  const state = sync?.status === 'syncing' ? 'Syncing…' : sync?.status === 'offline' ? 'Offline' : sync?.status === 'error' ? 'Not synced' : 'Synced'
  return (
    <a href="#/settings" className="me-chip" title={`Signed in as ${user.email} · ${state}`} aria-label={`Account: ${full}`}>
      {photo ? <img src={photo} alt="" referrerPolicy="no-referrer" /> : <span className="me-initial">{first[0]?.toUpperCase()}</span>}
      <span className="me-name">{first}</span>
      <span className={'sync-dot ' + (sync?.status ?? '')} />
    </a>
  )
}

function Shell() {
  const { loaded } = useStore()
  const route = useRoute()
  const [sheet, setSheet] = useState<SheetState>(null)
  const theme = useTheme()
  const [toastMsg, setToastMsg] = useState('')
  const [toastAction, setToastAction] = useState<{ label: string; run: () => void }>()
  const toastTimer = useRef<number | undefined>(undefined)

  const toast = useCallback((msg: string, action?: { label: string; run: () => void }) => {
    setToastMsg(msg)
    setToastAction(action)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => { setToastMsg(''); setToastAction(undefined) }, action ? 7000 : 2400)
  }, [])

  const ui = useMemo<UI>(
    () => ({
      openLog: (draft = {}) => setSheet({ kind: 'meal', draft }),
      openPage: (page = {}) => setSheet({ kind: 'page', draft: page }),
      openIdea: (idea = {}) => setSheet({ kind: 'idea', draft: idea }),
      toast,
    }),
    [toast],
  )
  const close = useCallback(() => setSheet(null), [])
  useEffect(captureSharedLink, [])

  const [section, sub] = route
  const today = todayISO()
  const month = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  let screen
  if (section === 'book' && sub) screen = <BookPage id={sub} />
  else if (section === 'book') screen = <Book />
  else if (section === 'ideas' && sub) screen = <IdeaPage id={sub} />
  else if (section === 'ideas') screen = <Ideas />
  else if ((section === 'recipes' || section === 'budget') && sub) screen = <BudgetRecipePage id={sub} />
  else if (section === 'recipes' || section === 'budget') screen = <BudgetRecipes />
  else if (section === 'menus') screen = <Menus key={sub ?? 'lean'} mode={sub === 'cheap' ? 'cheap' : sub === 'saved' ? 'saved' : 'lean'} />
  else if (section === 'settings') screen = <Settings />
  else if (section === 'prices') screen = <Prices key={sub ?? 'compare'} tab={sub === 'sandwich' ? 'sandwich' : sub === 'list' ? 'list' : 'compare'} />
  else if (section === 'bowls') screen = <Bowls />
  else screen = <Today />

  return (
    <UICtx.Provider value={ui}>
      <header className="masthead">
        <div className="masthead-inner">
          <a href="#/today" className="wordmark">The Plate</a>
          <span className="issue">Issue № {dayOfYear(today)} · {month}</span>
          <button className="theme-btn" onClick={() => theme.set(theme.shown === 'dark' ? 'light' : 'dark')}
            aria-label={theme.shown === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme.shown === 'dark' ? 'Light mode' : 'Dark mode'}>
            {theme.shown === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
          <MeChip />
          <a href="#/settings" className={'header-gear' + (section === 'settings' ? ' active' : '')} aria-label="Settings"><IconGear /></a>
          <nav className="topnav">
            {NAV.map((n) => (
              <a key={n.id} href={'#/' + n.id} className={section === n.id || (n.id === 'recipes' && section === 'budget') ? 'active' : ''}>{n.label}</a>
            ))}
            <button className="btn primary small" onClick={() => ui.openLog()}>+ Log a meal</button>
          </nav>
        </div>
      </header>

      <main className="main">{loaded ? screen : <p className="muted center">Opening your book…</p>}</main>

      <nav className="tabbar">
        {TABS.slice(0, 2).map((n) => (
          <a key={n.id} href={'#/' + n.id} className={section === n.id || (n.id === 'recipes' && section === 'budget') ? 'active' : ''}>
            <span className="tab-icon">{n.icon}</span>{n.label}
          </a>
        ))}
        <button className="fab" onClick={() => ui.openLog()} aria-label="Log a meal">+</button>
        {TABS.slice(2).map((n) => (
          <a key={n.id} href={'#/' + n.id} className={section === n.id || (n.id === 'recipes' && section === 'budget') ? 'active' : ''}>
            <span className="tab-icon">{n.icon}</span>{n.label}
          </a>
        ))}
      </nav>

      {sheet?.kind === 'meal' && <EntrySheet kind="meal" draft={sheet.draft} onClose={close} />}
      {sheet?.kind === 'page' && <EntrySheet kind="page" draft={sheet.draft} onClose={close} />}
      {sheet?.kind === 'idea' && <IdeaSheet draft={sheet.draft} onClose={close} />}
      <div className={'toast' + (toastMsg ? ' show' : '') + (toastAction ? ' has-action' : '')} role="status">
        {toastMsg}
        {toastAction && (
          <button className="toast-action" onClick={() => { toastAction.run(); setToastMsg(''); setToastAction(undefined) }}>{toastAction.label}</button>
        )}
      </div>
    </UICtx.Provider>
  )
}

export default function App() {
  const auth = useAuthState()
  useTheme() // keeps the theme right on the sign-in page too
  if (accountsEnabled && auth.checking && !auth.offline) return <p className="muted center" style={{ paddingTop: '30vh' }}>Opening your book…</p>
  if (accountsEnabled && !auth.user && !auth.offline) return <SignIn onOffline={auth.enterOffline} />
  return (
    <AuthCtx.Provider value={auth}>
      {/* A new account gets a fresh store, so nobody sees anyone else's book. */}
      <StoreProvider key={auth.user?.id ?? 'local'} userId={auth.user?.id}>
        <Shell />
      </StoreProvider>
    </AuthCtx.Provider>
  )
}
