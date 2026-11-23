import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { DEFAULT_GOALS, forgetAccountOnDevice, useStore } from '../store'
import { accountsEnabled, signOut, useAuth } from '../lib/supabase'
import type { Backup } from '../store'
import { useUI } from '../ui'
import { todayISO } from '../lib/nutrition'
import { useTheme } from '../lib/theme'
import type { ThemeChoice } from '../lib/theme'
import { PASSCODE_KEY, getPasscode, getSpend, resetSpend } from '../lib/importer'

export function Settings() {
  const store = useStore()
  const ui = useUI()
  const [g, setG] = useState(() => ({
    calories: String(store.goals.calories),
    protein: String(store.goals.protein),
    carbs: String(store.goals.carbs),
    fat: String(store.goals.fat),
  }))
  const fileRef = useRef<HTMLInputElement>(null)
  const [passcode, setPasscode] = useState(getPasscode)
  const savePasscode = () => {
    try {
      localStorage.setItem(PASSCODE_KEY, passcode.trim())
      ui.toast('Passcode saved on this device')
    } catch {
      ui.toast('Couldn’t save it in this browser')
    }
  }

  const saveGoals = (e: FormEvent) => {
    e.preventDefault()
    const n = (v: string, d: number) => {
      const x = parseFloat(v)
      return Number.isFinite(x) && x > 0 ? x : d
    }
    store.setGoals({
      calories: n(g.calories, DEFAULT_GOALS.calories),
      protein: n(g.protein, DEFAULT_GOALS.protein),
      carbs: n(g.carbs, DEFAULT_GOALS.carbs),
      fat: n(g.fat, DEFAULT_GOALS.fat),
    })
    ui.toast('Goals saved')
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(store.exportAll())], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `the-plate-backup-${todayISO()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const importData = async (f?: File) => {
    if (!f) return
    try {
      const data = JSON.parse(await f.text()) as Backup
      if (data.app !== 'the-plate') throw new Error('That file is not a Plate backup.')
      if (!confirm(`Replace everything here with this backup (${data.meals.length} meals, ${data.pages.length} book pages)?`)) return
      store.importAll(data)
      ui.toast('Backup restored')
    } catch (e) {
      ui.toast((e as Error).message || 'Could not read that file')
    }
  }

  return (
    <div className="page settings">
      <header className="page-head">
        <span className="kicker">Settings</span>
        <h1 className="display">The Fine Print</h1>
      </header>

      <section className="card">
        <h2 className="section-title">Daily goals</h2>
        <form onSubmit={saveGoals}>
          <div className="grid4">
            {(['calories', 'protein', 'carbs', 'fat'] as const).map((k) => (
              <label key={k} className="field">
                <span className="kicker">{k === 'calories' ? 'Calories' : k + ' g'}</span>
                <input className="input" inputMode="decimal" value={g[k]} onChange={(e) => setG({ ...g, [k]: e.target.value })} />
              </label>
            ))}
          </div>
          <div className="row-end"><button className="btn primary">Save goals</button></div>
        </form>
      </section>

      <section className="card">
        <h2 className="section-title">Put it on your phone</h2>
        <p>Open this app’s web address on your phone, then:</p>
        <ul className="plain">
          <li><b>iPhone (Safari):</b> tap Share, then “Add to Home Screen”.</li>
          <li><b>Android (Chrome):</b> tap the ⋮ menu, then “Install app” or “Add to Home screen”.</li>
        </ul>
        <p className="muted small">It opens full screen like a regular app and works offline.</p>
      </section>

      <AppearanceCard />

      {!accountsEnabled && <section className="card">
        <h2 className="section-title">Recipe import passcode</h2>
        <p className="muted small">
          Only needed once the app is online and its recipe import is locked with a passcode (so strangers can’t use up your AI
          credits). Enter the same passcode on each of your devices.
        </p>
        <div className="row-start">
          <input className="input passcode" type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)} placeholder="Passcode" autoComplete="off" />
          <button className="btn" onClick={savePasscode}>Save</button>
        </div>
      </section>}

      <AISpendCard />

      <AccountCard />

      <section className="card">
        <h2 className="section-title">Backup</h2>
        <p className="muted small">{store.meals.length} meals logged · {store.pages.length} book pages · {store.custom.length} custom menu items · {store.ideas.length} clippings</p>
        <div className="row-start">
          <button className="btn" onClick={exportData}>Download backup</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Restore from backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files?.[0])} />
        </div>
      </section>
    </div>
  )
}

function AISpendCard() {
  const [spend, setSpend] = useState(getSpend)
  return (
    <section className="card">
      <h2 className="section-title">AI spending</h2>
      {spend ? (
        <p>
          <b>${spend.costUsd.toFixed(2)}</b> on this device since {new Date(spend.since).toLocaleDateString()} ·{' '}
          {spend.imports} recipe import{spend.imports === 1 ? '' : 's'}, {spend.tidies} tidy-up{spend.tidies === 1 ? '' : 's'}
          {spend.calls ? ` · about ${(spend.costUsd / spend.calls * 100).toFixed(1)}¢ each` : ''}
        </p>
      ) : (
        <p className="muted">No AI calls tracked on this device yet.</p>
      )}
      <p className="muted small">
        Worked out from the tokens each call used, at Claude Opus 5.5 list prices. Your exact bill is on console.anthropic.com under Usage.
      </p>
      {spend && <button className="link-btn" onClick={() => { resetSpend(); setSpend(null) }}>Reset the count</button>}
    </section>
  )
}

function AppearanceCard() {
  const theme = useTheme()
  const options: { id: ThemeChoice; label: string }[] = [
    { id: 'system', label: 'Match my device' },
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ]
  return (
    <section className="card">
      <h2 className="section-title">Appearance</h2>
      <div className="seg">
        {options.map((o) => (
          <button key={o.id} className={theme.choice === o.id ? 'active' : ''} onClick={() => theme.set(o.id)}>{o.label}</button>
        ))}
      </div>
      <p className="muted small">The sun / moon button at the top switches quickly too. Saved on this device.</p>
    </section>
  )
}

function ago(t: number) {
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 10) return 'just now'
  if (s < 60) return `${s} seconds ago`
  const m = Math.round(s / 60)
  return m < 60 ? `${m} min ago` : new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function AccountCard() {
  const { user } = useAuth()
  const { sync } = useStore()
  const ui = useUI()
  const [busy, setBusy] = useState(false)
  if (!accountsEnabled || !user) {
    return (
      <section className="card">
        <h2 className="section-title">Sync</h2>
        <p className="muted">This copy of the app runs without accounts, so your data is saved on this device only. Use a backup to move it.</p>
      </section>
    )
  }
  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email
  const photo = user.user_metadata?.avatar_url as string | undefined
  const label = !sync ? '' : sync.status === 'syncing' ? 'Syncing…'
    : sync.status === 'offline' ? 'Offline. Changes will sync when you’re back online.'
    : sync.status === 'error' ? 'Couldn’t sync just now. It will keep trying.'
    : sync.lastSynced ? `Synced ${ago(sync.lastSynced)}` : 'Ready'
  const out = async () => {
    if (!confirm('Sign out on this device? Your data stays in your account and comes back when you sign in.')) return
    setBusy(true)
    sync?.now() // last push before leaving
    await new Promise((r) => setTimeout(r, 1500))
    await forgetAccountOnDevice(user.id)
    await signOut()
    ui.toast('Signed out')
  }
  return (
    <section className="card">
      <h2 className="section-title">Account</h2>
      <div className="account-row">
        {photo && <img src={photo} alt="" referrerPolicy="no-referrer" />}
        <div className="grow">
          <b>{name}</b>
          {name !== user.email && <div className="muted small">{user.email}</div>}
          <div className="muted small"><span className={'sync-dot ' + (sync?.status ?? '')} />{label}</div>
        </div>
        <button className="btn ghost small" onClick={() => sync?.now()} disabled={sync?.status === 'syncing'}>Sync now</button>
        <button className="btn small" onClick={out} disabled={busy}>{busy ? 'Signing out…' : 'Sign out'}</button>
      </div>
      <p className="muted small">Everything you log is saved to your account and shows up on any phone or computer where you sign in.</p>
    </section>
  )
}
