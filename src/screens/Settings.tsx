import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { DEFAULT_GOALS, useStore } from '../store'
import type { Backup } from '../store'
import { useUI } from '../ui'
import { todayISO } from '../lib/nutrition'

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

      <section className="card">
        <h2 className="section-title">Sync</h2>
        <p className="muted">
          Cloud sync between your phone and PC is next on the list. Until then, your data is saved on this device. Use a backup to
          move it between devices.
        </p>
      </section>

      <section className="card">
        <h2 className="section-title">Backup</h2>
        <p className="muted small">{store.meals.length} meals logged · {store.pages.length} book pages · {store.custom.length} custom menu items</p>
        <div className="row-start">
          <button className="btn" onClick={exportData}>Download backup</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Restore from backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files?.[0])} />
        </div>
      </section>
    </div>
  )
}
