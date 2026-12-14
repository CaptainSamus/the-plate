import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { go, useUI } from '../ui'
import type { Macros } from '../types'
import { CHAINS, MENU_DATA_NOTE, OZ_NOTE } from '../data/menus'
import { defaultSlot, leanScore, todayISO, uid } from '../lib/nutrition'
import { LEGACY_CHECKED, findNearby, fmtMiles } from '../lib/location'
import { MacroLine, ScoreBadge } from '../components/bits'
import { IconHeart } from '../components/icons'

type Sort = 'lean' | 'value' | 'protein' | 'calories' | 'price'
type CheapSort = 'food' | 'weight' | 'protein' | 'price'
type Band = 'cheap' | 'mid' | 'any'

const BANDS: { id: Band; label: string; max: number; min: number }[] = [
  { id: 'cheap', label: 'Cheap cheap · under $5', min: 0, max: 5 },
  { id: 'mid', label: 'Middle · $5 to $10', min: 5, max: 10 },
  { id: 'any', label: 'Up to $15', min: 0, max: 15 },
]
const CHEAP_SORTS: { id: CheapSort; label: string }[] = [
  { id: 'food', label: 'Most calories per $' },
  { id: 'weight', label: 'Most oz per $' },
  { id: 'protein', label: 'Most protein per $' },
  { id: 'price', label: 'Cheapest' },
]

interface Row extends Macros {
  key: string
  name: string
  place: string
  chainId: string
  note?: string
  customId?: string
  basePrice?: number
  price?: number
  priceIsMine: boolean
  /** The price came from your store's list in My Prices. */
  priceFromStore?: string
  oz?: number
}

const MINE = 'mine'
const ANY_PRICE = 25

const SORTS: { id: Sort; label: string }[] = [
  { id: 'lean', label: 'Best ratio' },
  { id: 'value', label: 'Protein per $' },
  { id: 'protein', label: 'Most protein' },
  { id: 'calories', label: 'Fewest cal' },
  { id: 'price', label: 'Cheapest' },
]

const money = (n: number) => '$' + n.toFixed(2)

export function Menus({ mode = 'lean' }: { mode?: 'lean' | 'cheap' | 'saved' }) {
  const cheap = mode === 'cheap'
  const savedMode = mode === 'saved'
  const { custom, saveCustom, deleteCustom, savePage, prices, setPrice, location, setLocation, saved, toggleSaved, priceBook } = useStore()
  const ui = useUI()
  const [chain, setChain] = useState('all')
  const [sort, setSort] = useState<Sort>('lean')
  const [maxCal, setMaxCal] = useState(800)
  const [minPro, setMinPro] = useState(20)
  const [maxPrice, setMaxPrice] = useState(ANY_PRICE)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState<string | null>(null) // null = closed, string = prefilled place
  const [showFar, setShowFar] = useState(false)
  const [editingPrice, setEditingPrice] = useState<string | null>(null)
  const [band, setBand] = useState<Band>('cheap')
  const [cheapSort, setCheapSort] = useState<CheapSort>('food')
  const [decent, setDecent] = useState(false)

  // Chains added to the app after the zip was searched are "unknown", so they still show.
  const checked = location?.checked ?? LEGACY_CHECKED
  const isNear = (chainId: string) => chainId === MINE || !location || !!location.nearby[chainId] || !checked.includes(chainId)
  const unchecked = location ? CHAINS.filter((c) => !checked.includes(c.id)) : []
  const visibleChains = CHAINS.filter((c) => showFar || isNear(c.id))

  const rows = useMemo(() => {
    const all: Row[] = [
      ...CHAINS.flatMap((c) =>
        c.items.map((it) => {
          const key = c.id + ':' + it.name
          // Your store's current price (from My Prices) beats the built-in estimate.
          const fromBook = it.match
            ? priceBook.filter((p) => p.name === it.match).sort((a, b) => b.date.localeCompare(a.date))[0]
            : undefined
          return {
            ...it, key, place: c.name, chainId: c.id, basePrice: fromBook?.price ?? it.price,
            price: prices[key] ?? fromBook?.price ?? it.price, priceIsMine: prices[key] !== undefined,
            priceFromStore: prices[key] === undefined && fromBook ? fromBook.date : undefined,
          }
        }),
      ),
      ...custom.map((c) => ({
        ...c, key: 'c:' + c.id, chainId: MINE, customId: c.id, basePrice: c.price, priceIsMine: true,
      })),
    ]
    const needle = q.trim().toLowerCase()
    const placeOk = (r: Row) => (chain === 'all' ? showFar || isNear(r.chainId) : r.chainId === chain)
    const searchOk = (r: Row) => !needle || r.name.toLowerCase().includes(needle) || r.place.toLowerCase().includes(needle)

    if (savedMode) {
      // Everything you saved, wherever it is, newest save first.
      return all.filter((r) => saved.includes(r.key) && searchOk(r)).sort((a, b) => saved.indexOf(a.key) - saved.indexOf(b.key))
    }

    if (cheap) {
      const b = BANDS.find((x) => x.id === band)!
      const calPer = (r: Row) => r.calories / r.price!
      const proPer = (r: Row) => r.protein / r.price!
      const ozPer = (r: Row) => (r.oz ? r.oz / r.price! : -1)
      const by: Record<CheapSort, (a: Row, b: Row) => number> = {
        food: (x, y) => calPer(y) - calPer(x),
        weight: (x, y) => ozPer(y) - ozPer(x),
        protein: (x, y) => proPer(y) - proPer(x),
        price: (x, y) => x.price! - y.price!,
      }
      return all
        .filter((r) => r.price && r.price > 0 && r.price >= b.min && r.price <= b.max && placeOk(r) && searchOk(r) && (!decent || r.protein >= 20))
        .sort(by[cheapSort])
    }

    const filtered = all.filter(
      (r) =>
        placeOk(r) &&
        r.calories <= maxCal &&
        r.protein >= minPro &&
        (maxPrice >= ANY_PRICE || (r.price !== undefined && r.price <= maxPrice)) &&
        searchOk(r),
    )
    const perDollar = (r: Row) => (r.price ? r.protein / r.price : -1)
    const by: Record<Sort, (a: Row, b: Row) => number> = {
      lean: (a, b) => leanScore(b) - leanScore(a),
      value: (a, b) => perDollar(b) - perDollar(a),
      protein: (a, b) => b.protein - a.protein,
      calories: (a, b) => a.calories - b.calories,
      price: (a, b) => (a.price ?? 999) - (b.price ?? 999),
    }
    return filtered.sort(by[sort])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceBook, savedMode, saved, cheap, band, cheapSort, decent, chain, sort, maxCal, minPro, maxPrice, q, custom, prices, location, showFar])

  const logRow = (r: Row) =>
    ui.openLog({ name: r.name, place: r.place, calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat, notes: r.note, date: todayISO(), slot: defaultSlot() })

  const bookRow = (r: Row) => {
    const now = Date.now()
    savePage({ id: uid(), name: r.name, place: r.place, calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat, notes: r.note, createdAt: now, updatedAt: now })
    ui.toast(`${r.name} added to your book`)
  }

  const savePrice = (r: Row, raw: string) => {
    setEditingPrice(null)
    const v = parseFloat(raw.replace(/[^0-9.]/g, ''))
    if (r.customId) {
      const item = custom.find((c) => c.id === r.customId)
      if (item) saveCustom({ ...item, price: Number.isFinite(v) && v > 0 ? v : undefined })
      return
    }
    setPrice(r.key, Number.isFinite(v) && v > 0 ? v : null)
  }

  return (
    <div className="page menus">
      <header className="page-head">
        <span className="kicker">Eating out</span>
        <h1 className="display">{savedMode ? 'Saved' : cheap ? 'Cheap Eats' : 'The Lean List'}</h1>
        <p className="dek">
          {savedMode
            ? 'Orders you’ve saved for later. Nothing here is logged or in your book until you say so.'
            : cheap
            ? 'The most food your money can buy, ranked by calories per dollar across the places near you.'
            : 'The most protein for the fewest calories (and dollars), ranked across the places near you.'}
        </p>
        <div className="seg mode-tabs">
          <button className={mode === 'lean' ? 'active' : ''} onClick={() => go('menus')}>Leanest</button>
          <button className={cheap ? 'active' : ''} onClick={() => go('menus/cheap')}>Cheap eats</button>
          <button className={savedMode ? 'active' : ''} onClick={() => go('menus/saved')}>Saved{(() => { const n = saved.filter((k) => !k.startsWith('pg:')).length; return n ? ` · ${n}` : '' })()}</button>
        </div>
      </header>

      {!savedMode && <>
      <LocationBar
        onFound={(loc) => {
          setLocation(loc)
          setChain('all')
          const n = Object.keys(loc.nearby).length
          ui.toast(n ? `Found ${n} of our ${CHAINS.length} chains near ${loc.label}` : `None of our chains are within ${loc.radiusMi} mi`)
        }}
      />

      <div className="chip-row wrap">
        <button className={'chip' + (chain === 'all' ? ' active' : '')} onClick={() => setChain('all')}>
          {location && !showFar ? 'Near me' : 'Everywhere'}
        </button>
        {visibleChains.map((c) => (
          <button key={c.id} className={'chip' + (chain === c.id ? ' active' : '') + (isNear(c.id) ? '' : ' far')} onClick={() => setChain(c.id)}>
            {c.name}
            {location?.nearby[c.id] && <span className="chip-dist">{fmtMiles(location.nearby[c.id].nearestMi)}</span>}
          </button>
        ))}
        <button className={'chip mine' + (chain === MINE ? ' active' : '')} onClick={() => setChain(MINE)}>My places</button>
      </div>
      {(unchecked.length > 0 || (location && CHAINS.some((c) => !isNear(c.id)))) && (
        <div className="chip-meta">
          {location && CHAINS.some((c) => !isNear(c.id)) && (
            <button className="link-btn chip-toggle" onClick={() => setShowFar((v) => !v)}>
              {showFar ? 'Hide chains not near me' : (() => {
                const n = CHAINS.filter((c) => !isNear(c.id)).length
                return `Show ${n} chain${n === 1 ? '' : 's'} not near me`
              })()}
            </button>
          )}
          {unchecked.length > 0 && (
            <span className="muted small">
              {unchecked.length <= 3
                ? `${unchecked.map((c) => c.name).join(', ')} ${unchecked.length === 1 ? 'is' : 'are'} new.`
                : `${unchecked.length} new chains added.`}{' '}
              Search your zip again to check which ones are near you.
            </span>
          )}
        </div>
      )}

      {savedMode ? null : cheap ? (
        <div className="filters cheap-filters">
          <div className="seg small">
            {BANDS.map((b) => (
              <button key={b.id} className={band === b.id ? 'active' : ''} onClick={() => setBand(b.id)}>{b.label}</button>
            ))}
          </div>
          <div className="seg small sorts">
            {CHEAP_SORTS.map((s) => (
              <button key={s.id} className={cheapSort === s.id ? 'active' : ''} onClick={() => setCheapSort(s.id)}>{s.label}</button>
            ))}
          </div>
          <label className="check">
            <input type="checkbox" checked={decent} onChange={(e) => setDecent(e.target.checked)} /> Only real meals (20g+ protein)
          </label>
          <input className="input search" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      ) : (
      <div className="filters">
        <label className="range">
          <span className="kicker">Under {maxCal} cal</span>
          <input type="range" min={150} max={1200} step={25} value={maxCal} onChange={(e) => setMaxCal(+e.target.value)} />
        </label>
        <label className="range">
          <span className="kicker">At least {minPro}g protein</span>
          <input type="range" min={0} max={70} step={5} value={minPro} onChange={(e) => setMinPro(+e.target.value)} />
        </label>
        <label className="range">
          <span className="kicker">{maxPrice >= ANY_PRICE ? 'Any price' : `Under ${money(maxPrice)}`}</span>
          <input type="range" min={3} max={ANY_PRICE} step={1} value={maxPrice} onChange={(e) => setMaxPrice(+e.target.value)} />
        </label>
        <div className="seg small sorts">
          {SORTS.map((s) => (
            <button key={s.id} className={sort === s.id ? 'active' : ''} onClick={() => setSort(s.id)}>{s.label}</button>
          ))}
        </div>
        <input className="input search" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      )}
      </>}

      {!savedMode && (chain === MINE || custom.length === 0 || adding !== null) && (
        <div className="mine-box">
          {adding !== null ? (
            <AddPlaceForm
              initialPlace={adding}
              onCancel={() => setAdding(null)}
              onSave={(item) => {
                const now = Date.now()
                saveCustom({ id: uid(), createdAt: now, updatedAt: now, ...item })
                setAdding(null)
                ui.toast('Added to My places')
              }}
            />
          ) : (
            <p>
              Eat somewhere that isn’t listed? <button className="link-btn" onClick={() => setAdding('')}>Add an item from any restaurant</button>{' '}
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
              <span className="kicker">
                {r.place}
                {location?.nearby[r.chainId] && <span className="dist"> · {fmtMiles(location.nearby[r.chainId].nearestMi)}</span>}
              </span>
              <div className="lean-name">{r.name}</div>
              {r.note && <div className="lean-note-text">{r.note}</div>}
              <div className="lean-meta">
                <MacroLine m={r} />
                {cheap && r.price ? (
                  <>
                    {cheapSort === 'weight' && r.oz
                      ? <span className="value-badge">{(r.oz / r.price).toFixed(1)} oz per $</span>
                      : <span className="value-badge">{Math.round(r.calories / r.price)} cal per $</span>}
                    {r.oz && <span className="muted small">{r.oz} oz of food{cheapSort === 'weight' ? '' : ` · ${(r.oz / r.price).toFixed(1)} oz per $`}</span>}
                    <span className="muted small">{(r.protein / r.price).toFixed(1)}g protein per $</span>
                  </>
                ) : (
                  <>
                    <ScoreBadge m={r} />
                    {r.price && r.protein > 0 && <span className="muted small">{(r.protein / r.price).toFixed(1)}g protein per $</span>}
                    {r.oz && <span className="muted small">≈{r.oz} oz</span>}
                  </>
                )}
              </div>
            </div>
            <div className="lean-side">
              {editingPrice === r.key ? (
                <input
                  className="input price-input"
                  autoFocus
                  inputMode="decimal"
                  defaultValue={r.price?.toFixed(2) ?? ''}
                  placeholder="0.00"
                  onBlur={(e) => savePrice(r, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                    if (e.key === 'Escape') setEditingPrice(null)
                  }}
                  aria-label={`Your price for ${r.name}`}
                />
              ) : (
                <button className="price" onClick={() => setEditingPrice(r.key)} title="Tap to set your local price">
                  {r.price ? money(r.price) : 'Add price'}
                  <small>{r.price ? (r.priceIsMine ? 'your price' : r.priceFromStore ? 'your store' : 'est.') : ''}</small>
                </button>
              )}
              <div className="lean-actions">
                <button className="btn small primary" onClick={() => logRow(r)}>Log</button>
                <button className="btn small ghost" onClick={() => bookRow(r)}>+ Book</button>
                <button className={'btn small ghost save-btn' + (saved.includes(r.key) ? ' on' : '')} aria-pressed={saved.includes(r.key)}
                  onClick={() => {
                    const was = saved.includes(r.key)
                    toggleSaved(r.key)
                    ui.toast(was ? `Removed ${r.name} from Saved` : `Saved ${r.name}`, { label: 'Undo', run: () => toggleSaved(r.key) })
                  }}>
                  <IconHeart filled={saved.includes(r.key)} /> {saved.includes(r.key) ? 'Saved' : 'Save'}
                </button>
                {r.customId && (
                  <button className="btn small ghost danger" onClick={() => confirm(`Remove ${r.name}?`) && deleteCustom(r.customId!)}>Remove</button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {rows.length === 0 && savedMode && (
        <div className="empty">
          <p><b>Nothing saved yet.</b></p>
          <p className="muted">Tap <b>Save</b> on anything in the Lean List or Cheap Eats to keep it here, without logging it or adding it to your book.</p>
        </div>
      )}
      {rows.length === 0 && !savedMode && (
        <p className="muted center">
          {cheap ? 'Nothing with a price fits that budget here. Try a different price range, or add prices to your places.' : 'Nothing fits those filters. Try raising the calorie or price limit, or lowering the protein floor.'}
        </p>
      )}

      {location && location.others.length > 0 && (
        <section className="others">
          <h2 className="section-title">Also near you</h2>
          <p className="muted small">These places are within {location.radiusMi} mi but don’t have menu data in the app yet. Tap one to add your go-to order.</p>
          <div className="chip-row wrap">
            {location.others.map((o) => (
              <button key={o.name} className="chip" onClick={() => { setAdding(o.name); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                {o.name}<span className="chip-dist">{fmtMiles(o.nearestMi)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="fineprint">
        {MENU_DATA_NOTE}{cheap && ` “Cal per $” and “oz per $” show how much food you get for each dollar; deals and app coupons can beat these prices. ${OZ_NOTE}`}{' '}Food Lion prices come from your list in My Prices when it has them. The score is grams of protein per 100 calories: 10+ is elite, 7+ great, 5+ solid.
        {location && ' Restaurant locations come from OpenStreetMap, which can miss newer stores.'}
      </p>
    </div>
  )
}

function LocationBar({ onFound }: { onFound: (l: NonNullable<ReturnType<typeof useStore>['location']>) => void }) {
  const { location, setLocation } = useStore()
  const [editing, setEditing] = useState(!location)
  const [zip, setZip] = useState(location?.zip ?? '')
  const [radius, setRadius] = useState(location?.radiusMi ?? 10)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const clean = zip.trim()
    if (!/^\d{5}$/.test(clean)) {
      setError('Enter a 5-digit US zip code.')
      return
    }
    setBusy(true)
    setError('')
    try {
      onFound(await findNearby(clean, radius))
      setEditing(false)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (location && !editing) {
    return (
      <div className="locbar">
        <span className="loc-pin" aria-hidden="true">●</span>
        <span>
          Showing places within <b>{location.radiusMi} mi</b> of <b>{location.label}</b> ({location.zip})
        </span>
        <span className="spacer" />
        <button className="link-btn" onClick={() => setEditing(true)}>Change</button>
        <button className="link-btn muted-link" onClick={() => { setLocation(null); setEditing(true) }}>Clear</button>
      </div>
    )
  }

  return (
    <form className="locbar editing" onSubmit={submit}>
      <label className="field zip">
        <span className="kicker">Your zip code</span>
        <input className="input" inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value)} placeholder="78701" />
      </label>
      <label className="field">
        <span className="kicker">Within</span>
        <select className="input select" value={radius} onChange={(e) => setRadius(+e.target.value)}>
          {[3, 5, 10, 15, 25].map((r) => <option key={r} value={r}>{r} miles</option>)}
        </select>
      </label>
      <button className="btn primary" disabled={busy}>{busy ? 'Searching…' : 'Find places near me'}</button>
      {location && <button type="button" className="btn ghost" onClick={() => setEditing(false)}>Cancel</button>}
      {busy && <p className="clip-status loc-wait">Checking OpenStreetMap for restaurants near you. This can take up to 30 seconds, and only happens when you change your zip.</p>}
      {error && <p className="loc-error">{error}</p>}
    </form>
  )
}

function AddPlaceForm({
  onSave, onCancel, initialPlace,
}: {
  onSave: (i: Macros & { place: string; name: string; price?: number; oz?: number }) => void
  onCancel: () => void
  initialPlace: string
}) {
  const [place, setPlace] = useState(initialPlace)
  const [name, setName] = useState('')
  const [m, setM] = useState({ calories: '', protein: '', carbs: '', fat: '', price: '', oz: '' })
  const n = (v: string) => Math.max(0, parseFloat(v) || 0)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!place.trim() || !name.trim()) return
    const price = parseFloat(m.price)
    const oz = parseFloat(m.oz)
    onSave({
      oz: Number.isFinite(oz) && oz > 0 ? oz : undefined,
      place: place.trim(), name: name.trim(),
      calories: n(m.calories), protein: n(m.protein), carbs: n(m.carbs), fat: n(m.fat),
      price: Number.isFinite(price) && price > 0 ? price : undefined,
    })
  }
  return (
    <form className="add-place" onSubmit={submit}>
      <div className="grid2">
        <label className="field"><span className="kicker">Restaurant</span><input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Joe’s Grill" required /></label>
        <label className="field"><span className="kicker">Item</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Grilled chicken plate" required autoFocus={!!initialPlace} /></label>
      </div>
      <div className="grid5">
        {(['calories', 'protein', 'carbs', 'fat', 'price', 'oz'] as const).map((k) => (
          <label key={k} className="field">
            <span className="kicker">{k === 'calories' ? 'Calories' : k === 'price' ? 'Price $' : k === 'oz' ? 'Weight oz' : k + ' g'}</span>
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
