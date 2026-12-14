import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import type { Bowl, BowlIngredient, BowlStep, PricePoint } from '../types'
import { BOWL_INGREDIENTS, STEPS } from '../data/bowl'
import { defaultSlot, todayISO, uid } from '../lib/nutrition'
import { money, toOunces } from '../lib/cost'
import { matchPrices } from '../lib/pricebook'
import { MacroLine, ScoreBadge } from '../components/bits'
import { BowlVisual, IngredientSwatch } from '../components/BowlVisual'

type Pick = { ing: BowlIngredient; qty: number }

/** Cost of one portion: your store's price from My Prices when it has the product, else the estimate. */
function portionCost(ing: BowlIngredient, book: PricePoint[]): { cost: number; store?: string } {
  if (ing.buy && book.length) {
    const hit = matchPrices(ing.buy.search, book, 1)[0]
    const pkgOz = hit?.sure ? toOunces(hit.p.size) : undefined
    if (hit && pkgOz) return { cost: (hit.p.price * ing.buy.oz) / pkgOz, store: hit.p.store }
  }
  return { cost: ing.cost }
}

function totals(items: Pick[], book: PricePoint[]) {
  const t = { calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0 }
  for (const { ing, qty } of items) {
    t.calories += ing.calories * qty
    t.protein += ing.protein * qty
    t.carbs += ing.carbs * qty
    t.fat += ing.fat * qty
    t.cost += portionCost(ing, book).cost * qty
  }
  return {
    calories: Math.round(t.calories), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat),
    cost: Math.round(t.cost * 100) / 100,
  }
}

const qtyLabel = (q: number) => {
  if (q === 0.5) return '½'
  if (q === 1.5) return '1½'
  if (q === 2.5) return '2½'
  const r = Math.round(q * 100) / 100
  return Number.isInteger(r) ? String(r) : String(Math.round(r * 10) / 10)
}

interface ParsedUnit {
  base: number
  unit: string
  step: number
}

const FRACS: Record<string, number> = { '¼': 0.25, '⅓': 0.33, '½': 0.5, '⅔': 0.67, '¾': 0.75 }

/** Pulls a natural editable unit from a portion string (prefers oz when present, e.g. "1 cup (4.5 oz)" -> 4.5 oz). */
function parsePortion(portion: string): ParsedUnit {
  const ozMatch = portion.match(/(\d+(?:\.\d+)?)\s*oz\b/i)
  if (ozMatch) {
    const base = parseFloat(ozMatch[1])
    return { base, unit: 'oz', step: base <= 1.5 ? 0.25 : 0.5 }
  }
  const m = portion.match(/^([¼⅓½⅔¾]|\d+(?:\.\d+)?)\s*([a-zA-Z]+)/)
  if (m) {
    const base = FRACS[m[1]] ?? parseFloat(m[1])
    if (Number.isFinite(base) && base > 0) {
      const u = m[2].toLowerCase()
      const step = u === 'cup' || u === 'cups' || u === 'avocado' ? 0.25 : base <= 1 ? 0.25 : 0.5
      return { base, unit: u, step }
    }
  }
  return { base: 1, unit: '×', step: 0.25 }
}

function fmtAmount(qty: number, u: ParsedUnit): string {
  const val = Math.round(qty * u.base * 100) / 100
  const num = Number.isInteger(val) ? String(val) : String(Math.round(val * 10) / 10)
  return u.unit === '×' ? `${num}×` : `${num} ${u.unit}`
}

const PROTEIN_COLORS = [
  'var(--accent)',
  'var(--sage)',
  'var(--mustard)',
  '#5d84a6',
  '#9c6b8e',
  '#c47b5a',
]

function ProteinBreakdown({ items, total }: { items: Pick[]; total: number }) {
  const parts = items
    .map(({ ing, qty }) => ({ ing, qty, protein: ing.protein * qty }))
    .filter((x) => x.protein > 0)
    .sort((a, b) => b.protein - a.protein)

  if (!parts.length || total <= 0) return null

  const exactTotal = parts.reduce((sum, x) => sum + x.protein, 0)
  const fmtG = (g: number) => (Number.isInteger(g) ? String(g) : g.toFixed(1))

  return (
    <div className="bowl-protein" aria-label="Protein breakdown">
      <div className="bp-head">
        <span className="kicker">Protein breakdown</span>
        <span className="bp-total">{total}g total</span>
      </div>
      <div className="bp-bar" role="img" aria-label={parts.map((p) => `${p.ing.name} ${fmtG(p.protein)}g`).join(', ')}>
        {parts.map((p, idx) => {
          const pct = (p.protein / exactTotal) * 100
          const color = PROTEIN_COLORS[idx % PROTEIN_COLORS.length]
          return (
            <span
              key={p.ing.id}
              className="bp-seg"
              style={{ width: `${pct}%`, background: color }}
              title={`${p.qty !== 1 ? qtyLabel(p.qty) + '× ' : ''}${p.ing.name}: ${fmtG(p.protein)}g (${Math.round(pct)}%)`}
            />
          )
        })}
      </div>
      <ul className="bp-list">
        {parts.map((p, idx) => {
          const pct = Math.round((p.protein / exactTotal) * 100)
          const color = PROTEIN_COLORS[idx % PROTEIN_COLORS.length]
          return (
            <li key={p.ing.id}>
              <span className="bp-dot" style={{ background: color }} />
              <span className="bp-name">
                {p.ing.name}
                {p.qty !== 1 && <small> {qtyLabel(p.qty)}×</small>}
              </span>
              <span className="bp-val">
                <b>{fmtG(p.protein)}g</b>
                <small>{pct}%</small>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** A name for the bowl from what's in it, e.g. "Chicken & Rice Bowl". */
function autoName(items: Pick[]): string {
  const label = (x: Pick) => x.ing.short ?? x.ing.name
  const p = [...new Set(items.filter((x) => x.ing.step === 'protein').map(label))]
  const b = [...new Set(items.filter((x) => x.ing.step === 'base').map(label))]
  const protein = p.slice(0, 2).join(' & ')
  const base = b.slice(0, 2).join(' + ')
  const parts = [protein, base].filter(Boolean)
  return parts.length ? parts.join(' & ') + ' Bowl' : 'My Bowl'
}

export function Bowls() {
  const { bowls, saveBowl, deleteBowl, bowlIngredients, saveBowlIngredient, deleteBowlIngredient, priceBook } = useStore()
  const ui = useUI()
  const [items, setItems] = useState<Pick[]>([])
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<Bowl | null>(null)
  const [adding, setAdding] = useState<BowlStep | null>(null)
  const [adjustId, setAdjustId] = useState<string | null>(null)
  const [adjustText, setAdjustText] = useState<string | null>(null)
  const [sort, setSort] = useState<'new' | 'cheap' | 'value'>('new')

  const library = useMemo(() => [...BOWL_INGREDIENTS, ...bowlIngredients], [bowlIngredients])
  const t = totals(items, priceBook)
  const qtyOf = (id: string) => items.find((x) => x.ing.id === id)?.qty ?? 0

  const tap = (ing: BowlIngredient) => {
    setItems((list) => {
      const cur = list.find((x) => x.ing.id === ing.id)
      if (cur) {
        // Proteins: second tap = double. Everything else: tap again to remove.
        if (ing.step === 'protein' && cur.qty === 1) return list.map((x) => (x.ing.id === ing.id ? { ...x, qty: 2 } : x))
        return list.filter((x) => x.ing.id !== ing.id)
      }
      const next = [...list, { ing, qty: 1 }]
      // Two bases = half & half.
      const bases = next.filter((x) => x.ing.step === 'base')
      if (ing.step === 'base' && bases.length === 2 && bases.every((x) => x.qty === 1)) {
        return next.map((x) => (x.ing.step === 'base' ? { ...x, qty: 0.5 } : x))
      }
      return next
    })
  }

  const setQty = (id: string, q: number) => {
    const clean = Math.round(q * 1000) / 1000
    if (clean <= 0 && adjustId === id) setAdjustId(null)
    setItems((list) => (clean <= 0 ? list.filter((x) => x.ing.id !== id) : list.map((x) => (x.ing.id === id ? { ...x, qty: clean } : x))))
  }

  const skipBase = () => setItems((list) => list.filter((x) => x.ing.step !== 'base'))
  const noBase = items.length > 0 && !items.some((x) => x.ing.step === 'base')

  const reset = () => {
    setItems([])
    setName('')
    setEditing(null)
  }

  const bowlName = name.trim() || autoName(items)
  const describe = (list: Pick[]) =>
    list
      .map((x) => {
        const u = parsePortion(x.ing.portion)
        return `${fmtAmount(x.qty, u)} ${x.ing.name}`
      })
      .join(', ')

  const logIt = (list: Pick[], label: string) => {
    const tt = totals(list, priceBook)
    ui.openLog({
      name: label, place: 'Homemade', calories: tt.calories, protein: tt.protein, carbs: tt.carbs, fat: tt.fat,
      notes: describe(list) + (tt.cost ? ` · about ${money(tt.cost)} to make` : ''), date: todayISO(), slot: defaultSlot(),
    })
  }

  const save = () => {
    if (!items.length) return
    const now = Date.now()
    const b: Bowl = editing
      ? { ...editing, name: bowlName, items, updatedAt: now }
      : { id: uid(), name: bowlName, items, createdAt: now, updatedAt: now }
    saveBowl(b)
    setEditing(b)
    setName(b.name)
    ui.toast(editing ? 'Bowl updated' : `Saved “${b.name}”`)
  }

  const load = (b: Bowl) => {
    setItems(b.items)
    setName(b.name)
    setEditing(b)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const savedList = useMemo(() => {
    const withT = bowls.map((b) => ({ b, t: totals(b.items, priceBook) }))
    if (sort === 'cheap') withT.sort((x, y) => x.t.cost - y.t.cost)
    else if (sort === 'value') withT.sort((x, y) => (y.t.cost ? y.t.protein / y.t.cost : 0) - (x.t.cost ? x.t.protein / x.t.cost : 0))
    else withT.sort((x, y) => y.b.updatedAt - x.b.updatedAt)
    return withT
  }, [bowls, sort, priceBook])

  return (
    <div className="page bowls">
      <header className="page-head">
        <span className="kicker">Make it yourself</span>
        <h1 className="display">Bowl Builder</h1>
        <p className="dek">Build it visually: tap a base, protein, toppings, and sauce and watch your bowl come together.</p>
      </header>

      {/* Mobile live visual preview: stays at the top while you tap ingredients */}
      <div className="bowl-mobile-stage">
        <BowlVisual items={items} size="sm" uidSuffix="mob" />
        <div className="bms-info">
          <strong className="bms-title">{items.length ? bowlName : 'Your bowl'}</strong>
          <div className="bms-stats">
            <span><b>{t.calories}</b> cal</span>
            <span className="bms-pro"><b>{t.protein}g</b> protein</span>
            <span className="bms-cost"><b>{money(t.cost)}</b></span>
          </div>
        </div>
        {items.length > 0 && (
          <button className="btn small primary" onClick={() => document.querySelector('.bowl-summary')?.scrollIntoView({ behavior: 'smooth' })}>
            Finish
          </button>
        )}
      </div>

      <div className="bowl-layout">
        <div className="bowl-steps">
          {STEPS.map((s, n) => (
            <section key={s.id} className="bowl-step">
              <div className="bowl-step-head">
                <h2 className="section-title"><span className="step-num">{n + 1}</span>{s.title}</h2>
                <span className="muted small">{s.hint}</span>
              </div>
              <div className="ing-grid">
                {s.id === 'base' && (
                  <button className={'ing-chip skip' + (noBase ? ' on' : '')} onClick={skipBase}>
                    <b>No base</b><small>skip it</small>
                  </button>
                )}
                {library.filter((i) => i.step === s.id).map((i) => {
                  const q = qtyOf(i.id)
                  const pc = portionCost(i, priceBook)
                  return (
                    <button key={i.id} className={'ing-chip visual' + (q ? ' on' : '')} onClick={() => tap(i)} aria-pressed={q > 0}>
                      {q > 0 && <span className="ing-qty">{q === 2 && i.step === 'protein' ? '2×' : qtyLabel(q) + '×'}</span>}
                      <div className="ing-top">
                        <IngredientSwatch ing={i} />
                        <div className="ing-label">
                          <b>{i.name}</b>
                          <small>{i.portion}</small>
                        </div>
                      </div>
                      <div className="ing-pills">
                        <span>{i.calories} cal</span>
                        {i.protein > 0 && (
                          <span className={i.protein >= 10 ? 'ing-pro hi' : 'ing-pro'}>{i.protein}g P</span>
                        )}
                        <span className="ing-cost">{money(pc.cost)}{pc.store ? '*' : ''}</span>
                      </div>
                      {i.custom && (
                        <span className="ing-del" role="button" tabIndex={0} aria-label={`Delete ${i.name}`}
                          onClick={(e) => { e.stopPropagation(); if (confirm(`Delete ${i.name}?`)) deleteBowlIngredient(i.id) }}>✕</span>
                      )}
                    </button>
                  )
                })}
                <button className="ing-chip add" onClick={() => setAdding(adding === s.id ? null : s.id)}>
                  <b>+ Your own</b><small>anything else</small>
                </button>
              </div>
              {adding === s.id && (
                <CustomIngredient
                  step={s.id}
                  onCancel={() => setAdding(null)}
                  onSave={(i) => {
                    saveBowlIngredient(i)
                    setItems((l) => [...l, { ing: i, qty: 1 }])
                    setAdding(null)
                  }}
                />
              )}
            </section>
          ))}
          <p className="fineprint">
            Nutrition is approximate per portion (meats by raw weight, like the package label). Costs are typical grocery prices;
            ones marked * use your store’s price from My Prices.
          </p>
        </div>

        <aside className="bowl-summary">
          <div className="bowl-card">
            <div className="bowl-stage">
              <BowlVisual items={items} size="lg" uidSuffix="desk" />
            </div>
            <span className="kicker">{editing ? 'Editing saved bowl' : 'Your bowl'}</span>
            <input className="input bowl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={autoName(items)} aria-label="Bowl name" />
            {items.length === 0 ? (
              <p className="muted">Tap ingredients to start. Skip the base if you just want protein and toppings.</p>
            ) : (
              <ul className="bowl-items">
                {STEPS.flatMap((s) => items.filter((x) => x.ing.step === s.id)).map(({ ing, qty }) => {
                  const u = parsePortion(ing.portion)
                  const amount = Math.round(qty * u.base * 100) / 100
                  const isOpen = adjustId === ing.id
                  const sliderMax = Math.max(u.base * 3, amount)
                  return (
                    <li key={ing.id} className={isOpen ? 'adjusting' : ''}>
                      <div className="bi-row">
                        <IngredientSwatch ing={ing} />
                        <span className="bi-name">
                          {ing.name}
                          <small>{Math.round(ing.calories * qty)} cal · {Math.round(ing.protein * qty)}g P</small>
                        </span>
                        <span className="bi-qty">
                          <button className="icon-btn" onClick={() => setQty(ing.id, (amount - u.step) / u.base)} aria-label={`Less ${ing.name}`}>−</button>
                          <button
                            type="button"
                            className={'bi-amt' + (isOpen ? ' on' : '')}
                            onClick={() => {
                              setAdjustText(null)
                              setAdjustId(isOpen ? null : ing.id)
                            }}
                            title="Tap to type or slide exact amount"
                            aria-expanded={isOpen}
                          >
                            {fmtAmount(qty, u)}
                          </button>
                          <button className="icon-btn" onClick={() => setQty(ing.id, (amount + u.step) / u.base)} aria-label={`More ${ing.name}`}>+</button>
                        </span>
                      </div>
                      {isOpen && (
                        <div className="bi-adjust">
                          <input
                            type="range"
                            className="bi-slider"
                            min={0}
                            max={sliderMax}
                            step={u.step}
                            value={amount}
                            onChange={(e) => {
                              setAdjustText(null)
                              setQty(ing.id, parseFloat(e.target.value) / u.base)
                            }}
                            aria-label={`${ing.name} amount in ${u.unit}`}
                          />
                          <label className="bi-num-wrap">
                            <input
                              type="text"
                              className="input bi-num"
                              inputMode="decimal"
                              value={adjustText ?? String(amount)}
                              onFocus={() => setAdjustText(String(amount))}
                              onChange={(e) => {
                                const raw = e.target.value
                                setAdjustText(raw)
                                const v = parseFloat(raw)
                                if (Number.isFinite(v) && v > 0) setQty(ing.id, v / u.base)
                              }}
                              onBlur={() => {
                                const v = parseFloat(adjustText ?? '')
                                if (adjustText !== null && Number.isFinite(v) && v <= 0) setQty(ing.id, 0)
                                setAdjustText(null)
                              }}
                              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                              aria-label={`Exact ${ing.name} amount`}
                            />
                            <span>{u.unit}</span>
                          </label>
                          <button type="button" className="link-btn small-link bi-remove" onClick={() => setQty(ing.id, 0)}>Remove</button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
            <dl className="bowl-totals">
              <div><dt>Calories</dt><dd>{t.calories}</dd></div>
              <div><dt>Protein</dt><dd>{t.protein}g</dd></div>
              <div><dt>Carbs</dt><dd>{t.carbs}g</dd></div>
              <div><dt>Fat</dt><dd>{t.fat}g</dd></div>
              <div className="cost"><dt>Cost</dt><dd>{money(t.cost)}</dd></div>
            </dl>
            <ProteinBreakdown items={items} total={t.protein} />
            {items.length > 0 && (
              <div className="bowl-meta">
                <ScoreBadge m={t} />
                {t.cost > 0 && <span className="muted small">{(t.protein / t.cost).toFixed(1)}g protein per $ · {Math.round(t.calories / t.cost)} cal per $</span>}
              </div>
            )}
            <div className="bowl-actions">
              <button className="btn primary" disabled={!items.length} onClick={() => logIt(items, bowlName)}>Log it</button>
              <button className="btn" disabled={!items.length} onClick={save}>{editing ? 'Save changes' : 'Save bowl'}</button>
              {items.length > 0 && <button className="link-btn" onClick={reset}>{editing ? 'New bowl' : 'Clear'}</button>}
            </div>
          </div>
        </aside>
      </div>

      {/* Phone: floating summary bar with live mini bowl */}
      {/* Rendered on <body>: the page's entrance animation would otherwise pin it to the page, not the screen. */}
      {items.length > 0 && createPortal(
        <div className="bowl-mini">
          <BowlVisual items={items} size="xs" uidSuffix="mini" />
          <span><b>{t.calories}</b> cal · <b>{t.protein}g</b> protein · <b>{money(t.cost)}</b></span>
          <button className="btn small primary" onClick={() => document.querySelector('.bowl-summary')?.scrollIntoView({ behavior: 'smooth' })}>Done</button>
        </div>,
        document.body,
      )}

      <section className="saved-bowls">
        <div className="saved-head">
          <h2 className="section-title">Saved bowls</h2>
          {bowls.length > 1 && (
            <div className="seg small">
              <button className={sort === 'new' ? 'active' : ''} onClick={() => setSort('new')}>Newest</button>
              <button className={sort === 'cheap' ? 'active' : ''} onClick={() => setSort('cheap')}>Cheapest</button>
              <button className={sort === 'value' ? 'active' : ''} onClick={() => setSort('value')}>Protein per $</button>
            </div>
          )}
        </div>
        {bowls.length === 0 ? (
          <p className="muted">Bowls you save show up here, so you can log a favorite in one tap and see which ones are worth it.</p>
        ) : (
          <div className="bowl-cards">
            {savedList.map(({ b, t: bt }) => (
              <article key={b.id} className="saved-bowl">
                <div className="sb-head">
                  <BowlVisual items={b.items} size="sm" uidSuffix={`saved-${b.id}`} />
                  <div className="sb-head-text">
                    <div className="sb-top">
                      <h3>{b.name}</h3>
                      <span className="sb-cost">{money(bt.cost)}</span>
                    </div>
                    <MacroLine m={bt} />
                  </div>
                </div>
                <p className="muted small sb-items">{b.items.map((x) => x.ing.name).join(' · ')}</p>
                <div className="sb-meta">
                  <ScoreBadge m={bt} />
                  {bt.cost > 0 && <span className="muted small">{(bt.protein / bt.cost).toFixed(1)}g protein per $</span>}
                </div>
                <div className="sb-actions">
                  <button className="btn small primary" onClick={() => logIt(b.items, b.name)}>Log it</button>
                  <button className="btn small ghost" onClick={() => load(b)}>Edit</button>
                  <button className="btn small ghost danger" onClick={() => {
                    deleteBowl(b.id)
                    if (editing?.id === b.id) setEditing(null)
                    ui.toast(`Deleted “${b.name}”`, { label: 'Undo', run: () => saveBowl(b) })
                  }}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function CustomIngredient({ step, onSave, onCancel }: { step: BowlStep; onSave: (i: BowlIngredient) => void; onCancel: () => void }) {
  const [f, setF] = useState({ name: '', portion: '', calories: '', protein: '', carbs: '', fat: '', cost: '' })
  const n = (v: string) => Math.max(0, parseFloat(v) || 0)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!f.name.trim()) return
    onSave({
      id: 'c-' + uid(), step, custom: true, name: f.name.trim(), portion: f.portion.trim() || '1 serving',
      calories: n(f.calories), protein: n(f.protein), carbs: n(f.carbs), fat: n(f.fat), cost: n(f.cost),
    })
  }
  return (
    <form className="add-place bowl-custom" onSubmit={submit}>
      <div className="grid2">
        <label className="field"><span className="kicker">Name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Roasted chickpeas" required autoFocus /></label>
        <label className="field"><span className="kicker">One portion is</span><input className="input" value={f.portion} onChange={(e) => setF({ ...f, portion: e.target.value })} placeholder="½ cup" /></label>
      </div>
      <div className="grid5">
        {(['calories', 'protein', 'carbs', 'fat', 'cost'] as const).map((k) => (
          <label key={k} className="field">
            <span className="kicker">{k === 'calories' ? 'Calories' : k === 'cost' ? 'Cost $' : k + ' g'}</span>
            <input className="input" inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder="0" />
          </label>
        ))}
      </div>
      <div className="row-end">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary">Add to my ingredients</button>
      </div>
    </form>
  )
}
