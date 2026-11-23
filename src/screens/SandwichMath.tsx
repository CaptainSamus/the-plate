import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import type { LabelNutrition, PricePoint, Sandwich, SandwichPart, SandwichRole, SandwichStore, StorePick } from '../types'
import { FREEZES, ROLES, SANDWICH_PRESETS, STARTERS } from '../data/sandwich'
import type { PartPreset } from '../data/sandwich'
import { defaultSlot, todayISO, uid } from '../lib/nutrition'
import { money, toOunces } from '../lib/cost'
import { shortDate } from '../lib/pricebook'
import { findStores, getStore, readLabel, searchKroger, setStore } from '../lib/importer'
import { compressImage } from '../lib/image'
import type { KrogerMatch, KrogerStore } from '../lib/importer'
import { ScoreBadge } from '../components/bits'
import { makeLabel, packFromLabel, parseServing, servingIn } from '../lib/label'

// ---------- The math ----------

type PartLike = Omit<SandwichPart, 'id'>

type Mode = SandwichStore | 'both'
const MODE_KEY = 'plate:sandwich-stores'
const STORE_LABEL: Record<SandwichStore, string> = { foodlion: 'Food Lion', kroger: 'Kroger' }

/**
 * A part priced at the store(s) you chose: the exact product's price, pack size and label.
 * Nothing picked yet = no price (we don't guess).
 */
type Live = SandwichPart & { at?: StorePick }
function resolve(p: SandwichPart, mode: Mode): Live {
  const keys: SandwichStore[] = mode === 'both' ? ['foodlion', 'kroger'] : [mode]
  const picks = keys.map((k) => p.stores?.[k]).filter((x): x is StorePick => !!x && x.units > 0)
  if (!picks.length) return { ...p, packPrice: 0 }
  const best = picks.reduce((a, b) => (b.price / b.units < a.price / a.units ? b : a))
  const out: Live = { ...p, packPrice: best.price, packUnits: best.units, at: best }
  const per = best.nutrition && servingIn(best.nutrition, p.unit)
  if (best.nutrition && per) Object.assign(out, { servingUnits: per, calories: best.nutrition.calories, protein: best.nutrition.protein, carbs: best.nutrition.carbs, fat: best.nutrition.fat })
  return out
}

/** Picks made before a product's label was known pick it up from My Prices. */
function withBookLabels(p: SandwichPart, book: PricePoint[]): SandwichPart {
  const st = p.stores
  if (!st?.foodlion || st.foodlion.nutrition) return p
  const hit = book.find((b) => b.nutrition && /food\s*lion/i.test(b.store) && b.name === st.foodlion!.name)
  return hit ? { ...p, stores: { ...st, foodlion: { ...st.foodlion, nutrition: hit.nutrition } } } : p
}

/** A store's label in the form the math needs (Kroger sends the serving as text). */
const toLabel = (n?: Omit<LabelNutrition, 'servingQty' | 'servingUnit' | 'servingGrams'> & Partial<LabelNutrition>): LabelNutrition | undefined =>
  n ? { ...n, ...(n.servingQty ? {} : parseServing(n.serving)) } : undefined

/** What a new spot searches for first, at Food Lion and at Kroger. */
const FIRST_SEARCH: Record<SandwichRole, [string, string]> = {
  bread: ['bread', 'sandwich bread'],
  protein: ['sliced', 'lunch meat'],
  cheese: ['cheese slices', 'sliced cheese'],
  veg: ['lettuce', 'lettuce'],
  spread: ['mayo', 'mayonnaise'],
}

/** Starting numbers for a new spot: how much a sandwich uses and how the label counts it. */
function blankPart(role: SandwichRole): SandwichPart {
  const like = SANDWICH_PRESETS.find((x) => x.role === role)!
  return {
    id: uid(), role, name: ROLES.find((r) => r.id === role)?.title.split(' ')[0] ?? 'Item', search: FIRST_SEARCH[role][0], searchKroger: FIRST_SEARCH[role][1],
    packPrice: 0, packUnits: like.packUnits, unit: like.unit, perSandwich: like.perSandwich, servingUnits: like.servingUnits,
    calories: 0, protein: 0, carbs: 0, fat: 0, keepsDays: like.keepsDays,
  }
}

const fromPreset = ({ key: _k, ...p }: PartPreset): SandwichPart => ({ ...p, id: uid() })

/** Sandwiches one package makes (can be fractional). */
const perPack = (p: PartLike) => (p.perSandwich > 0 ? p.packUnits / p.perSandwich : Infinity)
const costEach = (p: PartLike) => (p.packUnits > 0 ? (p.packPrice / p.packUnits) * p.perSandwich : 0)
const macrosEach = (p: PartLike) => {
  const f = p.servingUnits > 0 ? p.perSandwich / p.servingUnits : 0
  return { calories: p.calories * f, protein: p.protein * f, carbs: p.carbs * f, fat: p.fat * f }
}
/** Sandwiches you'll actually get from the pack before it goes bad, making `perDay` a day. */
const usable = (p: PartLike, perDay: number) => {
  const all = Math.floor(perPack(p) + 1e-9)
  if (!p.keepsDays || perDay <= 0) return all
  return Math.max(1, Math.min(all, Math.floor(p.keepsDays * perDay + 1e-9)))
}

function totals(parts: Live[], perDay: number) {
  const t = { calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0, realCost: 0, packs: 0, unpriced: parts.filter((p) => !p.at).length }
  parts = parts.filter((p) => p.at)
  for (const p of parts) {
    const m = macrosEach(p)
    t.calories += m.calories
    t.protein += m.protein
    t.carbs += m.carbs
    t.fat += m.fat
    t.cost += costEach(p)
    // If part of the pack goes bad, the sandwiches you do make carry its whole price.
    t.realCost += Math.max(costEach(p), p.packPrice / Math.max(1, usable(p, perDay)))
    t.packs += p.packPrice
  }
  const limiter = parts.length ? parts.reduce((a, b) => (perPack(b) < perPack(a) ? b : a)) : undefined
  return { ...t, made: limiter ? Math.floor(perPack(limiter) + 1e-9) : 0, limiter }
}

const n1 = (x: number) => (Math.round(x * 10) / 10).toString()
const cents = (x: number) => (x < 1 ? Math.round(x * 100) + '¢' : money(x))
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : /(ch|sh|s)$/.test(w) ? 'es' : 's'}`
const unitWord = (u: string, n: number) =>
  n === 1 || /oz|tbsp/.test(u) ? u : u === 'leaf' ? 'leaves' : u.endsWith('y') ? u.slice(0, -1) + 'ies' : u + 's'
/** Units in a package from its size ("9 oz", "20 ct"), in the part's unit when we can tell. */
function unitsFromSize(size: string | undefined, unit: string, fallback: number): number {
  if (!size) return fallback
  if (/oz/.test(unit)) return toOunces(size.split(/\s+-\s+|\s{2,}/)[0]) ?? toOunces(size) ?? fallback
  const ct = size.match(/(\d+(?:\.\d+)?)\s*(ct|count|pk|pack|slices?|rolls?|tortillas?|wraps?|eggs?)\b/i)
  return ct ? parseFloat(ct[1]) : fallback
}
const plain = (name: string) => name.replace(/\s*\(.*?\)/g, '').trim()
/** Worth warning about: at least a quarter's worth goes bad before you use it. */
const wastes = (p: PartLike, perDay: number) => {
  const all = Math.floor(perPack(p) + 1e-9)
  return all > 0 && (p.packPrice * (all - usable(p, perDay))) / all >= 0.25
}
const addDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

function autoName(parts: SandwichPart[]) {
  const short = (p?: SandwichPart) => p?.name.replace(/\(.*?\)/g, '').replace(/^(sliced|deli counter|canned)\s+/i, '').trim()
  const main = short(parts.find((p) => p.role === 'protein'))
  const cheese = short(parts.find((p) => p.role === 'cheese'))?.replace(/\s*(slices|singles)$/i, '')
  const bits = [main, cheese].filter(Boolean)
  return bits.length ? bits.join(' & ') : 'My sandwich'
}

// ---------- Screen ----------

export function SandwichMath() {
  const { sandwiches, saveSandwich, deleteSandwich, priceBook, addNutrition } = useStore()
  const ui = useUI()
  const [parts, setParts] = useState<SandwichPart[]>([])
  const [name, setName] = useState('')
  const [perDay, setPerDay] = useState(1)
  const [plan, setPlan] = useState(10)
  const [editing, setEditing] = useState<Sandwich | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [mode, setModeState] = useState<Mode>(() => {
    try { return (localStorage.getItem(MODE_KEY) as Mode) || 'both' } catch { return 'both' }
  })
  const setMode = (m: Mode) => {
    setModeState(m)
    try { localStorage.setItem(MODE_KEY, m) } catch { /* ignore */ }
  }

  const labeled = parts.map((p) => withBookLabels(p, priceBook))
  const live = labeled.map((p) => resolve(p, mode))
  const t = totals(live, perDay)
  const title = name.trim() || autoName(parts)

  const start = (keys: string[], label: string) => {
    setParts(keys.map((k) => fromPreset(SANDWICH_PRESETS.find((p) => p.key === k)!)))
    setName(label)
    setEditing(null)
    setOpen(null)
  }
  const patch = (id: string, ch: Partial<SandwichPart>) => setParts((l) => l.map((p) => (p.id === id ? { ...p, ...ch } : p)))
  /** A new spot goes straight to the store search. */
  const addPart = (role: SandwichRole) => {
    const part = blankPart(role)
    setParts((l) => [...l, part])
    setOpen(part.id)
  }
  const reset = () => {
    setParts([])
    setName('')
    setEditing(null)
    setOpen(null)
  }

  const save = () => {
    const now = Date.now()
    const s: Sandwich = editing
      ? { ...editing, name: title, parts, perDay, updatedAt: now }
      : { id: uid(), name: title, parts, perDay, createdAt: now, updatedAt: now }
    saveSandwich(s)
    setEditing(s)
    setName(s.name)
    ui.toast(editing ? 'Sandwich updated' : `Saved “${s.name}”`)
  }
  const load = (s: Sandwich) => {
    setParts(s.parts)
    setName(s.name)
    setPerDay(s.perDay || 1)
    setEditing(s)
    setOpen(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const logIt = (list: SandwichPart[], label: string) => {
    const tt = totals(list.map((p) => resolve(withBookLabels(p, priceBook), mode)), perDay)
    ui.openLog({
      name: label, place: 'Homemade', calories: Math.round(tt.calories), protein: Math.round(tt.protein), carbs: Math.round(tt.carbs), fat: Math.round(tt.fat),
      notes: list.map((p) => `${n1(p.perSandwich)} ${unitWord(p.unit, p.perSandwich)} ${p.name}`).join(', ') + ` · about ${money(tt.cost)} to make`,
      date: todayISO(), slot: defaultSlot(),
    })
  }

  const ranked = useMemo(
    () => sandwiches.map((s) => ({ s, t: totals(s.parts.map((p) => resolve(withBookLabels(p, priceBook), mode)), s.perDay || 1) })).sort((a, b) => a.t.cost - b.t.cost),
    [sandwiches, mode, priceBook],
  )

  const spoils = live.filter((p) => wastes(p, perDay))
  const missing = live.filter((p) => !p.at).length

  return (
    <div className="sandwich">
      <section className="sw-stores">
        <span className="kicker">Prices from</span>
        <div className="sw-seg" role="group" aria-label="Which stores to price from">
          {(['foodlion', 'kroger', 'both'] as Mode[]).map((m) => (
            <button key={m} className={mode === m ? 'on' : ''} aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === 'both' ? 'Both (cheapest)' : STORE_LABEL[m]}
            </button>
          ))}
        </div>
        {parts.length > 0 && missing > 0 && (
          <span className="muted small">{missing} of {parts.length} not priced yet: tap it and pick the exact product at {mode === 'both' ? 'Food Lion or Kroger' : STORE_LABEL[mode]}.</span>
        )}
      </section>

      <section className="sw-intro">
        <p className="muted">
          Pick a starter (or start from scratch), then tap each spot and choose the exact product at your store.
          Prices, pack sizes, calories and protein come from the product you pick.
        </p>
        <div className="chip-row wrap">
          {STARTERS.map((s) => (
            <button key={s.name} className="chip" onClick={() => start(s.keys, s.name)}>{s.name}</button>
          ))}
          <button className="chip" onClick={() => { reset(); addPart('bread') }}>Start from scratch</button>
        </div>
      </section>

      <div className="bowl-layout">
        <div className="sw-parts">
          {ROLES.map((r) => {
            const mine = parts.filter((p) => p.role === r.id)
            return (
              <section key={r.id} className="sw-role">
                <div className="bowl-step-head">
                  <h2 className="section-title">{r.title}</h2>
                  <button className="link-btn" onClick={() => addPart(r.id)}>
                    + Add {r.id === 'veg' ? 'a veggie' : r.id === 'spread' ? 'a spread' : r.title.toLowerCase().split(' ')[0]}
                  </button>
                </div>
                {mine.map((p) => (
                  <PartCard
                    key={p.id}
                    part={withBookLabels(p, priceBook)}
                    onLabel={(store, name, lab) => { if (store === 'foodlion') addNutrition('Food Lion', { [name]: lab }) }}
                    mode={mode}
                    perDay={perDay}
                    book={priceBook}
                    open={open === p.id}
                    onToggle={() => setOpen(open === p.id ? null : p.id)}
                    onChange={(ch) => patch(p.id, ch)}
                    onRemove={() => setParts((l) => l.filter((x) => x.id !== p.id))}
                  />
                ))}
                {!mine.length && <p className="muted small sw-none">None. {r.id === 'bread' ? 'Lettuce wrap?' : ''}</p>}
              </section>
            )
          })}
          <p className="fineprint">
            Food Lion prices and labels come from My Prices; Kroger prices and labels are live from your Kroger store, sales included.
            “Keeps” is how long it lasts in the fridge once opened.
          </p>
        </div>

        <aside className="bowl-summary">
          <div className="bowl-card sw-card">
            <span className="kicker">{editing ? 'Editing saved sandwich' : 'Your sandwich'}</span>
            <input className="input bowl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={autoName(parts)} aria-label="Sandwich name" />
            {parts.length === 0 ? (
              <p className="muted">Pick a starter above to see the math.</p>
            ) : (
              <>
                <div className="sw-big">
                  <b>{money(t.cost)}</b><span>per sandwich</span>
                </div>
                {t.unpriced > 0 && <p className="sw-unpriced">Cost, calories and protein leave out {t.unpriced} item{t.unpriced === 1 ? '' : 's'} you haven’t picked a product for yet.</p>}
                <dl className="bowl-totals sw-macros">
                  <div><dt>Calories</dt><dd>{Math.round(t.calories)}</dd></div>
                  <div><dt>Protein</dt><dd>{Math.round(t.protein)}g</dd></div>
                  <div><dt>Carbs</dt><dd>{Math.round(t.carbs)}g</dd></div>
                  <div><dt>Fat</dt><dd>{Math.round(t.fat)}g</dd></div>
                </dl>
                <div className="bowl-meta">
                  <ScoreBadge m={t} />
                  {t.cost > 0 && <span className="muted small">{n1(t.protein / t.cost)}g protein per $</span>}
                </div>

                <div className="sw-block">
                  <h3>One of everything</h3>
                  <p>
                    <b>{money(t.packs)}</b> at the store makes <b>{plural(t.made, 'sandwich')}</b>.
                    {t.limiter && live.length > 1 && <> The <b>{plain(t.limiter.name).toLowerCase()}</b> runs out first.</>}
                  </p>
                  <ul className="sw-bars">
                    {[...live].sort((a, b) => perPack(a) - perPack(b)).map((p) => {
                      const n = perPack(p)
                      const most = Math.max(...live.map(perPack).filter(Number.isFinite), 1)
                      return (
                        <li key={p.id}>
                          <span className="sw-bar-name">{plain(p.name)}</span>
                          <span className="sw-bar"><i style={{ width: `${Math.min(100, (n / Math.min(most, 40)) * 100)}%` }} /></span>
                          <span className="sw-bar-n">{Number.isFinite(n) ? Math.floor(n + 1e-9) : '–'}</span>
                        </li>
                      )
                    })}
                  </ul>
                </div>

                <div className="sw-block">
                  <h3>Before it goes bad</h3>
                  <label className="sw-inline">
                    I make
                    <Stepper value={perDay} step={0.5} min={0.5} onChange={setPerDay} label="sandwiches a day" />
                    a day
                  </label>
                  {spoils.length === 0 ? (
                    <p className="good-note">At {n1(perDay)} a day you finish everything before it turns.</p>
                  ) : (
                    <>
                      <ul className="sw-spoil">
                        {spoils.map((p) => {
                          const use = usable(p, perDay)
                          const all = Math.floor(perPack(p) + 1e-9)
                          return (
                            <li key={p.id}>
                              <b>{p.name}</b>: keeps {plural(p.keepsDays ?? 0, 'day')} (opened today, good till {addDays(p.keepsDays ?? 0)}).
                              You’d use {use} of its {all} sandwiches; about {money((p.packPrice * (all - use)) / all)} goes in the trash.
                            </li>
                          )
                        })}
                      </ul>
                      <p className="small">
                        Counting what you throw out, it’s really <b>{money(t.realCost)}</b> a sandwich.
                      </p>
                      {[...new Set(spoils.map((p) => p.role))].map((r) => FREEZES[r] && <p key={r} className="muted small">Tip: {FREEZES[r]}</p>)}
                    </>
                  )}
                </div>

                <div className="sw-block">
                  <h3>Shopping for a stretch</h3>
                  <label className="sw-inline">
                    For
                    <Stepper value={plan} step={1} min={1} onChange={setPlan} label="sandwiches" />
                    sandwiches, buy:
                  </label>
                  <ul className="sw-buy">
                    {live.map((p) => {
                      const packs = p.packUnits > 0 ? Math.ceil((plan * p.perSandwich) / p.packUnits - 1e-9) : 0
                      const left = packs * p.packUnits - plan * p.perSandwich
                      return (
                        <li key={p.id}>
                          <span>{p.at ? <>{packs}× {p.at.name}</> : <>{p.name}</>}{mode === 'both' && p.at && <em className="sw-at-inline"> · {p.at.storeName}</em>}</span>
                          <span className="muted small">{!p.at ? 'no product picked' : left > 0 ? `${n1(left)} ${unitWord(p.unit, left)} left` : 'none left'}</span>
                          <b>{p.at ? money(packs * p.packPrice) : '–'}</b>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="small">
                    Total <b>{money(live.reduce((s, p) => s + Math.ceil((plan * p.perSandwich) / Math.max(p.packUnits, 1e-9) - 1e-9) * p.packPrice, 0))}</b>
                    {' '}for {plan}, or {money(t.cost * plan)} worth of what you actually eat.
                  </p>
                </div>
              </>
            )}
            <div className="bowl-actions">
              <button className="btn primary" disabled={!parts.length} onClick={() => logIt(parts, title)}>Log it</button>
              <button className="btn" disabled={!parts.length} onClick={save}>{editing ? 'Save changes' : 'Save sandwich'}</button>
              {parts.length > 0 && <button className="link-btn" onClick={reset}>{editing ? 'New sandwich' : 'Clear'}</button>}
            </div>
          </div>
        </aside>
      </div>

      {ranked.length > 0 && (
        <section className="saved-bowls">
          <div className="saved-head">
            <h2 className="section-title">Your sandwiches, cheapest first</h2>
          </div>
          <div className="bowl-cards">
            {ranked.map(({ s, t: st }) => (
              <article key={s.id} className="saved-bowl">
                <div className="sb-top">
                  <h3>{s.name}</h3>
                  <span className="sb-cost">{money(st.cost)}</span>
                </div>
                <p className="muted small sb-items">{s.parts.map((p) => p.name).join(' · ')}</p>
                <div className="sb-meta">
                  <span className="small"><b>{Math.round(st.calories)}</b> cal · <b>{Math.round(st.protein)}</b>p</span>
                  <span className="muted small">{money(st.packs)} makes {st.made}</span>
                </div>
                <div className="sb-actions">
                  <button className="btn small" onClick={() => load(s)}>Open</button>
                  <button className="btn small" onClick={() => logIt(s.parts, s.name)}>Log it</button>
                  <span className="spacer" />
                  <button className="link-btn" onClick={() => { if (confirm(`Delete ${s.name}?`)) { deleteSandwich(s.id); if (editing?.id === s.id) reset() } }}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

// ---------- Pieces ----------

function PartCard({ part: p, mode, perDay, book, open, onToggle, onChange, onRemove, onLabel }: {
  part: SandwichPart; mode: Mode; perDay: number; book: PricePoint[]; open: boolean
  onToggle: () => void; onChange: (ch: Partial<SandwichPart>) => void; onRemove: () => void
  /** A label you scanned, so My Prices keeps it for next time. */
  onLabel: (store: SandwichStore, name: string, lab: LabelNutrition) => void
}) {
  const l = resolve(p, mode)
  const n = Math.floor(perPack(l) + 1e-9)
  const m = macrosEach(l)
  const short = wastes(l, perDay)
  const shownStores: SandwichStore[] = mode === 'both' ? ['foodlion', 'kroger'] : [mode]
  // Opening a spot shows the store search right away for every store you haven't picked a product at.
  const [searching, setSearchingSet] = useState<Set<SandwichStore>>(new Set())
  useEffect(() => {
    if (open) setSearchingSet(new Set(shownStores.filter((k) => !p.stores?.[k])))
  }, [open, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggleSearch = (k: SandwichStore, on?: boolean) =>
    setSearchingSet((s) => { const x = new Set(s); if (on ?? !x.has(k)) x.add(k); else x.delete(k); return x })
  const setPick = (k: SandwichStore, pick: StorePick | undefined) => {
    const next = { ...(p.stores ?? {}) }
    if (pick) next[k] = pick
    else delete next[k]
    onChange({ stores: next })
  }
  return (
    <div className={'sw-part' + (open ? ' open' : '')}>
      <button className="sw-part-head" onClick={onToggle} aria-expanded={open}>
        <span className="sw-part-name">
          <b>{l.at ? l.at.name : p.name}</b>
          {l.at ? (
            <small>
              <span className="sw-at">{l.at.storeName}</span>
              {' '}{money(l.packPrice)} · {n1(l.packUnits)} {unitWord(p.unit, l.packUnits)} → <b>{plural(n, 'sandwich')}</b>
              {p.keepsDays ? <> · keeps {p.keepsDays}d{short && <span className="sw-warn"> ⚠</span>}</> : null}
            </small>
          ) : (
            <small><span className="sw-est">Pick the product</span> {n1(p.perSandwich)} {unitWord(p.unit, p.perSandwich)} per sandwich</small>
          )}
        </span>
        <span className="sw-part-each">
          <b>{l.at ? cents(costEach(l)) : '–'}</b>
          {l.at && <small>{Math.round(m.calories)} cal · {n1(m.protein)}p{!l.at.nutrition ? ' *' : ''}</small>}
        </span>
      </button>
      {open && (
        <div className="sw-edit">
          <p className="kicker sw-label-head">The exact product</p>
          {shownStores.map((k) => {
            const pick = p.stores?.[k]
            return (
              <div key={k} className="sw-pick">
                <div className="sw-pick-row">
                  <span className="sw-pick-store">{STORE_LABEL[k]}</span>
                  {pick ? (
                    <span className="sw-pick-name">
                      <b>{pick.name}</b>
                      <small>
                        {money(pick.price)}{pick.regular && pick.regular > pick.price ? ` (reg ${money(pick.regular)})` : ''}
                        {pick.size ? ` · ${pick.size}` : ''} · {pick.storeName}, {shortDate(pick.date)} · {cents((pick.price / Math.max(pick.units, 1e-9)) * p.perSandwich)} a sandwich
                      </small>
                    </span>
                  ) : (
                    <span className="muted small sw-pick-name">Not picked yet</span>
                  )}
                  <button className="btn small" onClick={() => toggleSearch(k)}>{searching.has(k) ? 'Hide' : pick ? 'Change' : 'Search'}</button>
                  {pick && <button className="icon-btn small-x" aria-label={`Clear ${STORE_LABEL[k]} product`} onClick={() => setPick(k, undefined)}>✕</button>}
                </div>
                {pick && !pick.nutrition && (
                  <ScanLabel
                    onRead={(lab) => {
                      const units = packFromLabel(lab, p.unit)
                      setPick(k, { ...pick, nutrition: lab, ...(units && !unitsFromSize([pick.size, pick.name].filter(Boolean).join(' '), p.unit, NaN) ? { units } : {}) })
                      const per = servingIn(lab, p.unit)
                      if (per) onChange({ servingUnits: per, calories: lab.calories, protein: lab.protein, carbs: lab.carbs, fat: lab.fat })
                      onLabel(k, pick.name, lab)
                    }}
                  />
                )}
                {pick?.nutrition && (
                  <p className="sw-label-line">
                    <b>{Math.round(pick.nutrition.calories)} cal · {n1(pick.nutrition.protein)}g protein</b> per {pick.nutrition.serving}
                    {pick.nutrition.servingsPerPack ? ` · ${n1(pick.nutrition.servingsPerPack)} servings` : ''}
                  </p>
                )}
                {pick && (
                  <div className="sw-pick-units">
                    <Num label={`${unitWord(p.unit, 2)} in this pack`} value={pick.units} onChange={(v) => setPick(k, { ...pick, units: v })} />
                    <span className="muted small">Check the package: “servings per container” × the serving size.</span>
                  </div>
                )}
                {searching.has(k) && (
                  <StoreSearch
                    store={k}
                    initial={(k === 'kroger' ? p.searchKroger : undefined) ?? p.search ?? plain(p.name)}
                    book={book}
                    unit={p.unit}
                    perSandwich={p.perSandwich}
                    onPick={(r) => {
                      const lab = r.nutrition
                      // Slices: the count in the name ("- 10 ct"); ounces: the size. Then the label's servings × serving.
                      const fromSize = unitsFromSize([r.size, r.name].filter(Boolean).join(' '), p.unit, NaN)
                      const units = Number.isFinite(fromSize) ? fromSize : (lab && packFromLabel(lab, p.unit)) || pick?.units || p.packUnits
                      setPick(k, {
                        name: r.name, size: r.size, price: r.price, regular: r.regular, saleEnds: r.saleEnds, storeName: r.storeName,
                        units, date: r.date ?? todayISO(), nutrition: lab,
                      })
                      // Keep the label on the spot too, so it shows when you edit it.
                      const per = lab && servingIn(lab, p.unit)
                      if (lab && per) onChange({ servingUnits: per, calories: lab.calories, protein: lab.protein, carbs: lab.carbs, fat: lab.fat })
                      toggleSearch(k, false)
                    }}
                    onCancel={() => toggleSearch(k, false)}
                  />
                )}
              </div>
            )
          })}

          <p className="kicker sw-label-head">How you use it</p>
          <div className="sw-grid">
            <label className="field sw-wide"><span className="kicker">Name</span>
              <input className="input" value={p.name} onChange={(e) => onChange({ name: e.target.value })} /></label>
            <Num label="Per sandwich" value={p.perSandwich} onChange={(v) => onChange({ perSandwich: v })} />
            <label className="field"><span className="kicker">Counted in</span>
              <input className="input" list="sw-units" value={p.unit} onChange={(e) => onChange({ unit: e.target.value })} /></label>
            <Num label="Keeps (days open)" value={p.keepsDays ?? 0} onChange={(v) => onChange({ keepsDays: v || undefined })} />
          </div>
          <datalist id="sw-units">{['slice', 'oz', 'tbsp', 'leaf', 'roll', 'wrap', 'egg', 'piece'].map((u) => <option key={u} value={u} />)}</datalist>
          <p className="kicker sw-label-head">{l.at?.nutrition ? `Label (${l.at.nutrition.serving} per serving, from ${l.at.storeName})` : 'From the label: one serving is'}</p>
          <div className="sw-grid">
            <Num label={`${unitWord(p.unit, 2)} per serving`} value={p.servingUnits} onChange={(v) => onChange({ servingUnits: v })} />
            <Num label="Calories" value={p.calories} onChange={(v) => onChange({ calories: v })} />
            <Num label="Protein g" value={p.protein} onChange={(v) => onChange({ protein: v })} />
            <Num label="Carbs g" value={p.carbs} onChange={(v) => onChange({ carbs: v })} />
            <Num label="Fat g" value={p.fat} onChange={(v) => onChange({ fat: v })} />
          </div>
          <div className="row-start">
            <span className="spacer" />
            <button className="link-btn" onClick={onRemove}>Remove</button>
            <button className="btn small primary" onClick={onToggle}>Done</button>
          </div>
        </div>
      )}
    </div>
  )
}

type Found = { name: string; size?: string; price: number; regular?: number; saleEnds?: string; storeName: string; when?: string; date?: string; nutrition?: LabelNutrition }

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9%]+/).filter((w) => w.length > 1)
const perOz = (f: Found) => {
  const oz = toOunces(f.size)
  return oz ? f.price / oz : Infinity
}

/**
 * Search one store for the exact product.
 * Kroger: the whole shelf at your Kroger store, live, 50 at a time as you scroll.
 * Food Lion: there's no public Food Lion catalog, so it searches the Food Lion items in My Prices
 * (everything you've bought there), and you can add one that isn't there yet.
 */
function StoreSearch({ store, initial, book, unit, perSandwich, onPick, onCancel }: {
  store: SandwichStore; initial: string; book: PricePoint[]; unit: string; perSandwich: number; onPick: (f: Found) => void; onCancel: () => void
}) {
  const { location, addPricePoints } = useStore()
  const [q, setQ] = useState(initial)
  const [kStore, setKStore] = useState<KrogerStore | null>(getStore)
  const [zip, setZip] = useState('')
  const [stores, setStores] = useState<KrogerStore[]>()
  const [results, setResults] = useState<Found[]>()
  const [next, setNext] = useState<number | null>(null)
  const [searched, setSearched] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sort, setSort] = useState<'match' | 'price' | 'oz' | 'protein' | 'cal'>('match')
  const [adding, setAdding] = useState(false)
  const end = useRef<HTMLLIElement>(null)

  // ---- Food Lion: exact matches (every word) first, then anything sharing a word ----
  const foodLion = useMemo(() => {
    if (store !== 'foodlion') return { exact: [] as PricePoint[], close: [] as PricePoint[], total: 0 }
    const latest = new Map<string, PricePoint>()
    for (const p of book) {
      if (!/food\s*lion/i.test(p.store)) continue
      const cur = latest.get(p.name)
      // Newest price wins, but keep a label any copy of this product has.
      if (!cur || p.date > cur.date) latest.set(p.name, !p.nutrition && cur?.nutrition ? { ...p, nutrition: cur.nutrition } : p)
      else if (!cur.nutrition && p.nutrition) latest.set(p.name, { ...cur, nutrition: p.nutrition })
    }
    const all = [...latest.values()]
    const ws = words(q)
    if (!ws.length) return { exact: all.sort((a, b) => a.name.localeCompare(b.name)), close: [], total: all.length }
    const scored = all.map((p) => {
      const hay = (p.name + ' ' + (p.receiptText ?? '')).toLowerCase()
      return { p, hits: ws.filter((w) => hay.includes(w)).length }
    })
    const exact = scored.filter((x) => x.hits === ws.length).map((x) => x.p).sort((a, b) => a.name.localeCompare(b.name))
    const close = scored.filter((x) => x.hits > 0 && x.hits < ws.length).sort((a, b) => b.hits - a.hits || a.p.name.localeCompare(b.p.name)).map((x) => x.p)
    return { exact, close, total: all.length }
  }, [store, q, book])

  // ---- Kroger: live shelf, paged ----
  const label = kStore?.name.replace(/\s+-\s+.*$/, '') ?? 'Kroger'
  const toFound = (m: KrogerMatch): Found => ({
    name: m.description, size: m.size, price: m.promo ?? m.regular ?? 0, regular: m.promo ? m.regular : undefined,
    saleEnds: m.promoEnds, storeName: label, nutrition: toLabel(m.nutrition),
  })
  const runKroger = async (e?: FormEvent, s = kStore, from = 0, as?: string) => {
    e?.preventDefault()
    const term = as ?? (from ? searched : q.trim())
    if (!s || term.length < 2 || busy) return
    setBusy(true)
    setError('')
    try {
      const r = await searchKroger(s.id, term, from)
      const page = r.results.map(toFound).filter((x) => x.price > 0)
      setResults((old) => {
        const base = from ? old ?? [] : []
        const seen = new Set(base.map((x) => x.name + '|' + x.size))
        return [...base, ...page.filter((x) => !seen.has(x.name + '|' + x.size))]
      })
      setNext(r.next)
      setSearched(term)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  // Search right away with the part's name.
  useEffect(() => { if (store === 'kroger' && kStore) void runKroger() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Keep loading as you scroll to the bottom of the list.
  useEffect(() => {
    const el = end.current
    if (!el || next === null || busy) return
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) void runKroger(undefined, kStore, next) }, {
      root: el.closest('.sw-results'), rootMargin: '0px 0px 200px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }) // eslint-disable-line react-hooks/exhaustive-deps

  const findKrogers = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const s = await findStores((zip || location?.zip || '').trim())
      setStores(s)
      if (!s.length) setError('No Kroger-family stores within 25 miles of that zip.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Broader searches when a specific one runs out: "sliced turkey lunch meat" -> "turkey lunch meat", "sliced turkey", "turkey".
  const wider = useMemo(() => {
    const ws = searched.split(/\s+/).filter((w) => w.length > 2)
    if (ws.length < 2) return []
    const out = new Set<string>()
    out.add(ws.slice(1).join(' '))
    out.add(ws.slice(0, 2).join(' '))
    const main = ws.find((w) => !/^(sliced|thin|deli|fresh|lunch|meat|large|light|low|reduced|fat|whole)$/i.test(w))
    if (main) out.add(main)
    out.delete(searched)
    return [...out].filter(Boolean).slice(0, 4)
  }, [searched])

  const fromBook = (p: PricePoint): Found => ({ name: p.name, size: p.size, price: p.price, regular: p.regular, storeName: p.store, when: shortDate(p.date), date: p.date, nutrition: p.nutrition })
  // Grams of protein you get per dollar, by the label: protein per serving × servings in the pack ÷ price.
  // Calories in the amount your sandwich uses; products without a label go last.
  const calsEach = (f: Found) => {
    const per = f.nutrition && servingIn(f.nutrition, unit)
    return f.nutrition && per ? (f.nutrition.calories * perSandwich) / per : Infinity
  }
  const proteinPerDollar = (f: Found) => (f.nutrition?.servingsPerPack ? (f.nutrition.protein * f.nutrition.servingsPerPack) / f.price : -1)
  const sorted = (l: Found[]) =>
    sort === 'price' ? [...l].sort((a, b) => a.price - b.price) : sort === 'oz' ? [...l].sort((a, b) => perOz(a) - perOz(b))
      : sort === 'protein' ? [...l].sort((a, b) => proteinPerDollar(b) - proteinPerDollar(a))
      : sort === 'cal' ? [...l].sort((a, b) => calsEach(a) - calsEach(b)) : l
  const main: Found[] = sorted(store === 'foodlion' ? foodLion.exact.map(fromBook) : results ?? [])
  const close: Found[] = store === 'foodlion' ? sorted(foodLion.close.map(fromBook)) : []

  const row = (f: Found, i: number) => (
    <li key={f.name + '|' + f.size + i}>
      <button type="button" onClick={() => onPick(f)}>
        <span className="sw-part-name">
          <b>{f.name}</b>
          <small>{[f.size, f.when, f.regular ? `sale, reg ${money(f.regular)}` : '', f.saleEnds ? `ends ${shortDate(f.saleEnds.slice(0, 10))}` : '',
            sort === 'oz' && Number.isFinite(perOz(f)) ? `${cents(perOz(f))}/oz` : ''].filter(Boolean).join(' · ')}</small>
          <Facts n={f.nutrition} unit={unit} perSandwich={perSandwich} price={f.price} />
        </span>
        <span className="sw-part-each"><b>{money(f.price)}</b></span>
      </button>
    </li>
  )

  return (
    <div className="sw-search">
      {store === 'kroger' && !kStore ? (
        <>
          <form className="row-start" onSubmit={findKrogers}>
            <span className="muted small">Which Kroger?</span>
            <input className="input zip-input" inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value)}
              placeholder={location?.zip || 'Zip code'} aria-label="Zip code" />
            <button className="btn small" disabled={busy}>{busy ? 'Finding…' : 'Find stores'}</button>
            <button type="button" className="link-btn" onClick={onCancel}>Cancel</button>
          </form>
          {stores && stores.length > 0 && (
            <ul className="sw-options">
              {stores.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => { setStore(s); setKStore(s); setStores(undefined); void runKroger(undefined, s) }}>
                    <span className="sw-part-name"><b>{s.name}</b><small>{s.address}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <form className="sw-search-bar" onSubmit={(e) => (store === 'kroger' ? runKroger(e) : e.preventDefault())}>
          <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoFocus enterKeyHint="search"
            placeholder={store === 'kroger' ? 'Search everything at Kroger' : 'Search your Food Lion items'} aria-label={`Search ${STORE_LABEL[store]}`} />
          {store === 'kroger' && <button className="btn small" disabled={busy}>{busy && !results ? 'Searching…' : 'Search'}</button>}
          <button type="button" className="icon-btn small-x" onClick={onCancel} aria-label="Close search">✕</button>
        </form>
      )}

      {(store === 'foodlion' || kStore) && (
        <div className="sw-search-tools">
          <span className="muted small">
            {store === 'kroger'
              ? <>
                  {results ? <>{results.length}{next !== null ? '+' : ''} products for “{searched}” at {kStore?.name}. </> : <>Live prices at {kStore?.name}. </>}
                  <button type="button" className="link-btn" onClick={() => { setStore(null); setKStore(null); setResults(undefined) }}>Change store</button>
                </>
              : <>{q.trim() ? `${foodLion.exact.length} of` : 'All'} your {foodLion.total} Food Lion items{q.trim() ? ' match' : ''}.</>}
          </span>
          <span className="chip-row">
            <button type="button" className={'chip' + (sort === 'match' ? ' active' : '')} onClick={() => setSort('match')}>{store === 'kroger' ? 'Best match' : 'A–Z'}</button>
            <button type="button" className={'chip' + (sort === 'price' ? ' active' : '')} onClick={() => setSort('price')}>Lowest price</button>
            <button type="button" className={'chip' + (sort === 'oz' ? ' active' : '')} onClick={() => setSort('oz')}>Per oz</button>
            <button type="button" className={'chip' + (sort === 'protein' ? ' active' : '')} onClick={() => setSort('protein')}>Protein per $</button>
            <button type="button" className={'chip' + (sort === 'cal' ? ' active' : '')} onClick={() => setSort('cal')}>Fewest cal</button>
          </span>
        </div>
      )}
      {error && <p className="loc-error">{error}</p>}

      {(main.length > 0 || close.length > 0 || (store === 'kroger' && results)) && (
        <ul className="sw-options sw-results">
          {main.map(row)}
          {close.length > 0 && <li className="sw-results-head kicker">Close matches</li>}
          {close.map(row)}
          {store === 'kroger' && next !== null && (
            <li ref={end}>
              <button type="button" className="sw-more" disabled={busy} onClick={() => runKroger(undefined, kStore, next)}>
                {busy ? 'Loading more…' : 'Show more'}
              </button>
            </li>
          )}
          {store === 'kroger' && results && next === null && results.length > 0 && (
            <li className="sw-results-end">
              <span className="muted small">That’s everything Kroger has for “{searched}”.</span>
              {wider.length > 0 && (
                <span className="chip-row wrap">
                  <span className="muted small">Search wider:</span>
                  {wider.map((w) => <button key={w} type="button" className="chip" onClick={() => { setQ(w); void runKroger(undefined, kStore, 0, w) }}>{w}</button>)}
                </span>
              )}
            </li>
          )}
        </ul>
      )}
      {store === 'kroger' && busy && !results && <p className="muted small">Checking the shelf…</p>}
      {store === 'kroger' && results && results.length === 0 && !busy && <p className="muted small">Nothing at Kroger for that. Try fewer or other words.</p>}

      {store === 'foodlion' && (
        <div className="sw-fl-note">
          {q.trim() && !main.length && !close.length && <p className="muted small">None of your Food Lion items match. Try one word, like “turkey”.</p>}
          <p className="muted small">
            Food Lion doesn’t offer a public product list, so this covers what you’ve bought there
            (your Past Purchases import in <a href="#/prices">My Prices</a>). Not on it?{' '}
            <button type="button" className="link-btn" onClick={() => setAdding(!adding)}>Add it from the shelf tag or foodlion.com</button>
          </p>
          {adding && (
            <AddFoodLion
              name={q}
              onSave={(f) => {
                addPricePoints([{ id: uid(), store: 'Food Lion', name: f.name, size: f.size, price: f.price, date: todayISO(), from: 'manual', createdAt: Date.now() }])
                onPick({ ...f, storeName: 'Food Lion', date: todayISO() })
              }}
            />
          )}
        </div>
      )}
    </div>
  )
}

/** Type in a Food Lion product exactly as the shelf tag or foodlion.com names it; it's saved to My Prices too. */
function AddFoodLion({ name: start, onSave }: { name: string; onSave: (f: { name: string; size?: string; price: number }) => void }) {
  const [name, setName] = useState('')
  const [size, setSize] = useState('')
  const [price, setPrice] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = parseFloat(price.replace(/[^0-9.]/g, ''))
    if (!name.trim() || !(v > 0)) return
    onSave({ name: name.trim(), size: size.trim() || undefined, price: Math.round(v * 100) / 100 })
  }
  return (
    <form className="sw-add" onSubmit={submit}>
      <label className="field sw-wide"><span className="kicker">Exact name</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={`Food Lion ${start || 'Sliced Turkey Breast'}`} required /></label>
      <label className="field"><span className="kicker">Size</span>
        <input className="input" value={size} onChange={(e) => setSize(e.target.value)} placeholder="9 oz" /></label>
      <label className="field"><span className="kicker">Price $</span>
        <input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="3.79" required /></label>
      <button className="btn small primary">Use it</button>
    </form>
  )
}

/** No label for this product yet: take a photo of the Nutrition Facts and the AI copies it (about 1–2¢). */
function ScanLabel({ onRead }: { onRead: (lab: LabelNutrition) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const go = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    setBusy(true)
    setError('')
    try {
      const r = await readLabel(await compressImage(f, 1600, 0.85))
      const lab = makeLabel(r.serving, r.servingsPerContainer, r)
      if (!lab) throw new Error('Couldn’t read the calories on that label.')
      onRead(lab)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="sw-scan">
      <span className="muted small">No nutrition label for this product yet.</span>
      <button type="button" className="btn small" disabled={busy} onClick={() => ref.current?.click()}>{busy ? 'Reading label…' : '📷 Scan the label'}</button>
      <input ref={ref} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { go(e.target.files); e.target.value = '' }} />
      {error && <span className="loc-error">{error}</span>}
    </div>
  )
}

/** A product's label in a search row: per serving, and for the amount your sandwich uses. */
function Facts({ n, unit, perSandwich, price }: { n?: LabelNutrition; unit: string; perSandwich: number; price: number }) {
  if (!n) return <small className="sw-facts none">No nutrition label yet</small>
  const per = servingIn(n, unit)
  const f = per ? perSandwich / per : 0
  const ppd = n.servingsPerPack ? (n.protein * n.servingsPerPack) / price : 0
  return (
    <small className="sw-facts">
      <b>{Math.round(n.calories)} cal · {n1(n.protein)}g protein</b> per {n.serving}
      {f > 0 && Math.abs(f - 1) > 0.01 && <> · <b>{Math.round(n.calories * f)} cal · {n1(n.protein * f)}g</b> in your {n1(perSandwich)} {unitWord(unit, perSandwich)}</>}
      {ppd > 0 && <> · {n1(ppd)}g protein per $</>}
    </small>
  )
}

/** A number box you can type freely in ("2.", "") without it fighting you. */
function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value))
  const [was, setWas] = useState(value)
  if (value !== was) {
    setWas(value)
    if (parseFloat(text) !== value) setText(String(value))
  }
  return (
    <label className="field">
      <span className="kicker">{label}</span>
      <input className="input" inputMode="decimal" value={text} onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setText(e.target.value)
          const v = parseFloat(e.target.value.replace(/[^0-9.]/g, ''))
          onChange(Number.isFinite(v) && v >= 0 ? v : 0)
        }} />
    </label>
  )
}

function Stepper({ value, step, min, onChange, label }: { value: number; step: number; min: number; onChange: (v: number) => void; label: string }) {
  return (
    <span className="bi-qty">
      <button className="icon-btn" onClick={() => onChange(Math.max(min, value - step))} aria-label={`Fewer ${label}`}>−</button>
      <b>{n1(value)}</b>
      <button className="icon-btn" onClick={() => onChange(value + step)} aria-label={`More ${label}`}>+</button>
    </span>
  )
}
