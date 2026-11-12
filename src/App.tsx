import { useCallback, useMemo, useRef, useState } from 'react'
import { StoreProvider, useStore } from './store'
import { UICtx, useRoute } from './ui'
import type { UI } from './ui'
import type { Draft, Page } from './types'
import { EntrySheet } from './components/EntrySheet'
import { Today } from './screens/Today'
import { Book, BookPage } from './screens/Book'
import { Menus } from './screens/Menus'
import { Settings } from './screens/Settings'
import { dayOfYear, todayISO } from './lib/nutrition'
import { IconBook, IconList, IconSettings, IconToday } from './components/icons'

type SheetState = { kind: 'meal'; draft: Draft } | { kind: 'page'; draft: Partial<Page> } | null

const NAV = [
  { id: 'today', label: 'Today', icon: <IconToday /> },
  { id: 'book', label: 'Book', icon: <IconBook /> },
  { id: 'menus', label: 'Lean List', icon: <IconList /> },
  { id: 'settings', label: 'Settings', icon: <IconSettings /> },
]

function Shell() {
  const { loaded } = useStore()
  const route = useRoute()
  const [sheet, setSheet] = useState<SheetState>(null)
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2400)
  }, [])

  const ui = useMemo<UI>(
    () => ({
      openLog: (draft = {}) => setSheet({ kind: 'meal', draft }),
      openPage: (page = {}) => setSheet({ kind: 'page', draft: page }),
      toast,
    }),
    [toast],
  )
  const close = useCallback(() => setSheet(null), [])

  const [section, sub] = route
  const today = todayISO()
  const month = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  let screen
  if (section === 'book' && sub) screen = <BookPage id={sub} />
  else if (section === 'book') screen = <Book />
  else if (section === 'menus') screen = <Menus />
  else if (section === 'settings') screen = <Settings />
  else screen = <Today />

  return (
    <UICtx.Provider value={ui}>
      <header className="masthead">
        <div className="masthead-inner">
          <a href="#/today" className="wordmark">The Plate</a>
          <span className="issue">Issue № {dayOfYear(today)} · {month}</span>
          <nav className="topnav">
            {NAV.map((n) => (
              <a key={n.id} href={'#/' + n.id} className={section === n.id ? 'active' : ''}>{n.label}</a>
            ))}
            <button className="btn primary small" onClick={() => ui.openLog()}>+ Log a meal</button>
          </nav>
        </div>
      </header>

      <main className="main">{loaded ? screen : <p className="muted center">Opening your book…</p>}</main>

      <nav className="tabbar">
        {NAV.slice(0, 2).map((n) => (
          <a key={n.id} href={'#/' + n.id} className={section === n.id ? 'active' : ''}>
            <span className="tab-icon">{n.icon}</span>{n.label}
          </a>
        ))}
        <button className="fab" onClick={() => ui.openLog()} aria-label="Log a meal">+</button>
        {NAV.slice(2).map((n) => (
          <a key={n.id} href={'#/' + n.id} className={section === n.id ? 'active' : ''}>
            <span className="tab-icon">{n.icon}</span>{n.label}
          </a>
        ))}
      </nav>

      {sheet?.kind === 'meal' && <EntrySheet kind="meal" draft={sheet.draft} onClose={close} />}
      {sheet?.kind === 'page' && <EntrySheet kind="page" draft={sheet.draft} onClose={close} />}
      <div className={'toast' + (toastMsg ? ' show' : '')} role="status">{toastMsg}</div>
    </UICtx.Provider>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
