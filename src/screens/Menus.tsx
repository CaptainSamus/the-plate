import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import type { Macros } from '../types'
import { CHAINS, MENU_DATA_NOTE } from '../data/menus'
import { defaultSlot, leanScore, todayISO, uid } from '../lib/nutrition'
import { MacroLine, ScoreBadge } from '../components/bits'

type Sort = 'lean' | 'protein' | 'calories'

interface Row extends Macros {
  key: string
  name: string
  place: string
  chainId: string
  note?: string
  customId?: string
}

const MINE = 'mine'

export function Menus() {
  const { custom, saveCustom, deleteCustom, savePage } = useStore()
  const ui = useUI()
  const [chain, setChain] = useState('all')
  const [sort, setSort] = useState<Sort>('lean')
  const [maxCal, setMaxCal] = useState(800)
  const [minPro, setMinPro] = useState(20)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)

  const rows = useMemo(() => {
    const all: Row[] = [
      ...CHAINS.flatMap((c) =>
        c.items.map((it) => ({ ...it, key: c.id + ':' + it.name, place: c.name, chainId: c.id })),
      ),
      ...custom.map((c) => ({ ...c, key: 'c:' + c.id, chainId: MINE, customId: c.id })),
    ]
    const needle = q.trim().toLowerCase()
    const filtered = all.filter(
      (r) =>
        (chain === 'all' || r.chainId === chain) &&
        r.calories <= maxCal &&
        r.protein >= minPro &&
        (!needle || r.name.toLowerCase().includes(needle) || r.place.toLowerCase().includes(needle)),
    )
    const by: Record<Sort, (a: Row, b: Row) => number> = {
      lean: (a, b) => leanScore(b) - leanScore(a),
      protein: (a, b) => b.protein - a.protein,
      calories: (a, b) => a.calories - b.calories,
    }
    return filtered.sort(by[sort])
  }, [chain, sort, maxCal, minPro, q, custom])

  const logRow = (r: Row) =>
    ui.openLog({ name: r.name, place: r.place, calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat, notes: r.note, date: todayISO(), slot: defaultSlot() })

  const bookRow = (r: Row) => {
    const now = Date.now()
    savePage({ id: uid(), name: r.name, place: r.place, calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat, notes: r.note, createdAt: now, updatedAt: now })
    ui.toast(`${r.name} added to your book`)
  }

  return (
    <div className="page menus">
      <header className="page-head">
        <span className="kicker">Eating out</span>
        <h1 className="display">The Lean List</h1>
        <p className="dek">The most protein for the fewest calories, ranked across the places you actually go.</p>
      </header>

      <div className="chip-row wrap">
        <button className={'chip' + (chain === 'all' ? ' active' : '')} onClick={() => setChain('all')}>Everywhere</button>
        {CHAINS.map((c) => (
          <button key={c.id} className={'chip' + (chain === c.id ? ' active' : '')} onClick={() => setChain(c.id)}>{c.name}</button>
        ))}
        <button className={'chip mine' + (chain === MINE ? ' active' : '')} onClick={() => setChain(MINE)}>My places</button>
      </div>

      <div className="filters">
        <label className="range">
          <span className="kicker">Under {maxCal} cal</span>
          <input type="range" min={150} max={1200} step={25} value={maxCal} onChange={(e) => setMaxCal(+e.target.value)} />
        </label>
        <label className="range">
          <span className="kicker">At least {minPro}g protein</span>
          <input type="range" min={0} max={70} step={5} value={minPro} onChange={(e) => setMinPro(+e.target.value)} />
        </label>
        <div className="seg small">
          {(['lean', 'protein', 'calories'] as Sort[]).map((s) => (
            <button key={s} className={sort === s ? 'active' : ''} onClick={() => setSort(s)}>
              {s === 'lean' ? 'Best ratio' : s === 'protein' ? 'Most protein' : 'Fewest cal'}
            </button>
          ))}
        </div>
        <input className="input search" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {(chain === MINE || custom.length === 0) && (
        <div className="mine-box">
          {adding ? (
            <AddPlaceForm
              onCancel={() => setAdding(false)}
              onSave={(item) => {
                const now = Date.now()
                saveCustom({ id: uid(), createdAt: now, updatedAt: now, ...item })
                setAdding(false)
                ui.toast('Added to My places')
              }}
            />
          ) : (
            <p>
              Eat somewhere that isn’t listed? <button className="link-btn" onClick={() => setAdding(true)}>Add an item from any restaurant</button>{' '}
              and it gets ranked alongside everything else.
            </p>
          )}
        </div>
      )}

      <ol className="lean-list">
        {rows.map((r, i) => (
          <li key={r.key} className="lean-row">
            <span className="rank">{String(i + 1).padStart(2, '0')}</span>
            <div className="lean-body">
              <span className="kicker">{r.place}</span>
              <div className="lean-name">{r.name}</div>
              {r.note && <div className="lean-note-text">{r.note}</div>}
              <div className="lean-meta">
                <MacroLine m={r} />
                <ScoreBadge m={r} />
              </div>
            </div>
            <div className="lean-actions">
              <button className="btn small primary" onClick={() => logRow(r)}>Log</button>
              <button className="btn small ghost" onClick={() => bookRow(r)}>+ Book</button>
              {r.customId && (
                <button className="btn small ghost danger" onClick={() => confirm(`Remove ${r.name}?`) && deleteCustom(r.customId!)}>Remove</button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {rows.length === 0 && <p className="muted center">Nothing fits those filters. Try raising the calorie limit or lowering the protein floor.</p>}

      <p className="fineprint">{MENU_DATA_NOTE} The score is grams of protein per 100 calories: 10+ is elite, 7+ great, 5+ solid.</p>
    </div>
  )
}

function AddPlaceForm({ onSave, onCancel }: { onSave: (i: Macros & { place: string; name: string; note?: string }) => void; onCancel: () => void }) {
  const [place, setPlace] = useState('')
  const [name, setName] = useState('')
  const [m, setM] = useState({ calories: '', protein: '', carbs: '', fat: '' })
  const n = (v: string) => Math.max(0, parseFloat(v) || 0)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!place.trim() || !name.trim()) return
    onSave({ place: place.trim(), name: name.trim(), calories: n(m.calories), protein: n(m.protein), carbs: n(m.carbs), fat: n(m.fat) })
  }
  return (
    <form className="add-place" onSubmit={submit}>
      <div className="grid2">
        <label className="field"><span className="kicker">Restaurant</span><input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Joe’s Grill" required /></label>
        <label className="field"><span className="kicker">Item</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Grilled chicken plate" required /></label>
      </div>
      <div className="grid4">
        {(['calories', 'protein', 'carbs', 'fat'] as const).map((k) => (
          <label key={k} className="field">
            <span className="kicker">{k === 'calories' ? 'Calories' : k + ' g'}</span>
            <input className="input" inputMode="decimal" value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} placeholder="0" />
          </label>
        ))}
      </div>
      <div className="row-end">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary">Add item</button>
      </div>
    </form>
  )
}
