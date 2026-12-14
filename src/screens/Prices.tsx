import { useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import type { PricePoint } from '../types'
import { compressImage } from '../lib/image'
import { readReceipt } from '../lib/importer'
import type { ReceiptItem } from '../lib/importer'
import { money } from '../lib/cost'
import { shortDate } from '../lib/pricebook'
import { looksLikeFoodLionList, parseFoodLionList } from '../lib/storeImport'
import { todayISO, uid } from '../lib/nutrition'
import { makeLabel } from '../lib/label'
import type { LabelNutrition } from '../types'
import { SandwichMath } from './SandwichMath'
import { CompareStores } from './CompareStores'

const STORES = ['Food Lion', 'Dollar General', 'Dollar Tree', 'Walmart', 'Kroger', 'Harris Teeter', 'Earth Fare', 'Sam’s Club']

const DOLLAR_GENERAL_STAPLES: { name: string; size: string; price: number }[] = [
  { name: 'Clover Valley Fruit Circles Cereal', size: '12.2 oz', price: 2.25 },
  { name: 'Clover Valley Honey Nut O’s', size: '12.2 oz', price: 2.35 },
  { name: 'Clover Valley Old Fashioned Oats', size: '42 oz', price: 2.95 },
  { name: 'Clover Valley Potato Chips', size: '8 oz', price: 2.25 },
  { name: 'Clover Valley Nacho Tortilla Chips', size: '9.75 oz', price: 2.50 },
  { name: 'Lay’s Classic Potato Chips', size: '8 oz', price: 4.50 },
  { name: 'Doritos Nacho Cheese', size: '9.25 oz', price: 5.50 },
  { name: 'Clover Valley Baked Cheese Crackers', size: '12.4 oz', price: 2.50 },
  { name: 'Clover Valley Creme Sandwich Cookies', size: '14.3 oz', price: 2.50 },
  { name: 'Clover Valley Cola (2L)', size: '67.6 oz', price: 1.25 },
  { name: 'Coca-Cola / Pepsi (2L)', size: '67.6 oz', price: 2.75 },
  { name: 'Clover Valley Soda 12-Pack', size: '12 cans', price: 4.50 },
  { name: 'Monster Energy (16 oz)', size: '16 oz', price: 2.65 },
  { name: 'Gatorade (28 oz)', size: '28 oz', price: 1.65 },
  { name: 'Clover Valley Purified Water 24-pk', size: '24 btls', price: 4.25 },
  { name: 'Clover Valley Large Eggs (12 ct)', size: '12 eggs', price: 3.35 },
  { name: 'Clover Valley Milk (1 gal)', size: '128 oz', price: 3.65 },
  { name: 'Clover Valley Shredded Cheddar', size: '8 oz', price: 2.50 },
  { name: 'Clover Valley White Bread', size: '20 oz', price: 1.50 },
  { name: 'Clover Valley Creamy Peanut Butter', size: '16 oz', price: 2.00 },
  { name: 'Clover Valley Mac & Cheese', size: '7.25 oz', price: 0.75 },
  { name: 'Clover Valley Chunk Light Tuna', size: '5 oz', price: 1.00 },
]

const DOLLAR_TREE_STAPLES: { name: string; size: string; price: number }[] = [
  { name: 'Chunk Chicken Breast (canned)', size: '5 oz', price: 1.25 },
  { name: 'StarKist Chunk Light Tuna', size: '5 oz', price: 1.25 },
  { name: 'Long-Grain White Rice', size: '32 oz', price: 1.25 },
  { name: 'Black Beans (canned)', size: '15.5 oz', price: 1.25 },
  { name: 'Chickpeas (canned)', size: '15 oz', price: 1.25 },
  { name: 'Frozen Broccoli Florets', size: '12 oz', price: 1.25 },
  { name: 'Frozen Sweet Corn', size: '12 oz', price: 1.25 },
  { name: 'Frozen Mixed Vegetables', size: '12 oz', price: 1.25 },
  { name: 'Penne / Spaghetti Pasta', size: '16 oz', price: 1.25 },
  { name: 'Marinara Pasta Sauce', size: '24 oz', price: 1.25 },
  { name: 'Diced Tomatoes (canned)', size: '14.5 oz', price: 1.25 },
  { name: 'Chunky Salsa', size: '16 oz', price: 1.25 },
  { name: 'Flour Tortillas (8 ct)', size: '11.5 oz', price: 1.25 },
  { name: 'Old-Fashioned Rolled Oats', size: '18 oz', price: 1.25 },
  { name: 'Peanut Butter', size: '12 oz', price: 1.25 },
  { name: 'Soy Sauce', size: '15 oz', price: 1.25 },
  { name: 'Honey', size: '12 oz', price: 1.25 },
  { name: 'Shredded Cheddar Cheese (Plus)', size: '8 oz', price: 3.00 },
]

type Draft = ReceiptItem & { keep: boolean }

export function Prices({ tab = 'compare' }: { tab?: 'compare' | 'list' | 'sandwich' }) {
  const { priceBook, addPricePoints, deletePricePoint } = useStore()
  const ui = useUI()
  const [q, setQ] = useState('')
  const [storeFilter, setStoreFilter] = useState('')
  const [adding, setAdding] = useState(false)

  const stores = useMemo(() => [...new Set(priceBook.map((p) => p.store))].sort(), [priceBook])
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return priceBook
      .filter((p) => !storeFilter || p.store === storeFilter)
      .filter((p) => !needle || (p.name + ' ' + (p.receiptText ?? '')).toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name) || b.date.localeCompare(a.date))
  }, [priceBook, q, storeFilter])

  const hasDollarTree = useMemo(() => priceBook.some((p) => p.store === 'Dollar Tree'), [priceBook])
  const hasDollarGeneral = useMemo(() => priceBook.some((p) => p.store === 'Dollar General'), [priceBook])

  const loadStoreStaples = (storeName: string, staples: { name: string; size: string; price: number }[]) => {
    const date = todayISO()
    const now = Date.now()
    const existing = new Set(priceBook.filter((p) => p.store === storeName).map((p) => p.name.toLowerCase()))
    const fresh: PricePoint[] = staples
      .filter((x) => !existing.has(x.name.toLowerCase()))
      .map((x) => ({ id: uid(), name: x.name, store: storeName, price: x.price, size: x.size, date, from: 'manual', createdAt: now }))
    if (!fresh.length) {
      ui.toast(`${storeName} staples are already in your price list.`)
      return
    }
    addPricePoints(fresh)
    setStoreFilter(storeName)
    ui.toast(`Added ${fresh.length} ${storeName} prices!`)
  }

  return (
    <div className="page prices">
      <header className="page-head">
        <span className="kicker">Price guide · groceries & snacks</span>
        <h1 className="display">Price Guide</h1>
        <p className="dek">Compare store-brand vs. name-brand prices across stores, see who’s cheapest before you shop, and track your own receipts.</p>
      </header>

      <nav className="subtabs" aria-label="Price Guide sections">
        <a href="#/prices" className={tab === 'compare' ? 'active' : ''}>Compare stores</a>
        <a href="#/prices/list" className={tab === 'list' ? 'active' : ''}>My receipts & prices</a>
        <a href="#/prices/sandwich" className={tab === 'sandwich' ? 'active' : ''}>Sandwich math</a>
      </nav>

      {tab === 'compare' ? <CompareStores /> : tab === 'sandwich' ? <SandwichMath /> : <>

      <ReceiptScanner
        onSave={(points) => {
          addPricePoints(points)
          ui.toast(`Saved ${points.length} price${points.length === 1 ? '' : 's'}`)
        }}
      />

      <div className="toolbar">
        <div className="chip-row wrap">
          <button className={'chip' + (!storeFilter ? ' active' : '')} onClick={() => setStoreFilter('')}>All stores</button>
          {stores.map((s) => (
            <button key={s} className={'chip' + (storeFilter === s ? ' active' : '')} onClick={() => setStoreFilter(s)}>{s}</button>
          ))}
        </div>
        <input className="input search" placeholder="Search prices" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn ghost" onClick={() => setAdding(!adding)}>+ Add a price</button>
        {!hasDollarTree && (
          <button className="btn ghost" onClick={() => loadStoreStaples('Dollar Tree', DOLLAR_TREE_STAPLES)}>+ Load Dollar Tree</button>
        )}
        {!hasDollarGeneral && (
          <button className="btn ghost" onClick={() => loadStoreStaples('Dollar General', DOLLAR_GENERAL_STAPLES)}>+ Load Dollar General</button>
        )}
      </div>

      {adding && (
        <ManualPrice
          onCancel={() => setAdding(false)}
          onSave={(p) => {
            addPricePoints([p])
            setAdding(false)
            ui.toast('Price saved')
          }}
        />
      )}

      {priceBook.length === 0 ? (
        <div className="empty">
          <p><b>No prices yet.</b></p>
          <p className="muted">Snap your next grocery receipt (or a few old ones) and every item lands here with what you paid.</p>
        </div>
      ) : (
        <ul className="price-list">
          {list.map((p) => (
            <li key={p.id}>
              <div className="pl-main">
                <span className="pl-name">{p.name}</span>
                <span className="muted small">
                  {p.store} · {shortDate(p.date)}{p.size ? ` · ${p.size}` : ''}{p.receiptText ? ` · “${p.receiptText}”` : ''}
                </span>
              </div>
              <span className="pl-price">
                {money(p.price)}
                {p.regular && <small>reg {money(p.regular)}</small>}
              </span>
              <button className="icon-btn small-x" aria-label={`Delete ${p.name}`} onClick={() => deletePricePoint(p.id)}>✕</button>
            </li>
          ))}
          {list.length === 0 && <li className="muted">Nothing matches.</li>}
        </ul>
      )}
      </>}
    </div>
  )
}

function ReceiptScanner({ onSave }: { onSave: (p: PricePoint[]) => void }) {
  const { priceBook, addNutrition } = useStore()
  const ui = useUI()
  const [shots, setShots] = useState<string[]>([])
  const [text, setText] = useState('')
  const [showText, setShowText] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [items, setItems] = useState<Draft[]>()
  const [store, setStore] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [fromList, setFromList] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const addFiles = async (files: FileList | null) => {
    if (!files) return
    const next: string[] = []
    // Receipts are tall and the print is small, so keep more pixels than for food photos.
    for (const f of Array.from(files).slice(0, 6)) next.push(await compressImage(f, 2200, 0.85))
    setShots((s) => [...s, ...next].slice(0, 6))
  }

  const read = async (e: FormEvent) => {
    e.preventDefault()
    if (!shots.length && !text.trim()) {
      setError('Add a photo of the receipt or paste its text.')
      return
    }
    // Nutrition labels gathered from a store's product pages: {"plateNutrition": {store, labels: {name: {...}}}}
    if (!shots.length && text.trim().startsWith('{"plateNutrition"')) {
      try {
        const j = JSON.parse(text.trim()).plateNutrition as { store: string; labels: Record<string, { serving: string; spc?: string; calories?: number; protein?: number; carbs?: number; fat?: number }> }
        const byName: Record<string, LabelNutrition> = {}
        for (const [name, l] of Object.entries(j.labels)) {
          const lab = l && makeLabel(l.serving, l.spc, l)
          if (lab) byName[name] = lab
        }
        const n = priceBook.filter((p) => p.store.toLowerCase() === j.store.toLowerCase() && byName[p.name]).length
        addNutrition(j.store, byName)
        ui.toast(`Added nutrition to ${n} ${j.store} item${n === 1 ? '' : 's'}`)
        reset()
      } catch {
        setError('That nutrition list didn’t read right.')
      }
      return
    }
    // A pasted Food Lion "Past Purchases" page is read right here, free.
    if (!shots.length && looksLikeFoodLionList(text)) {
      const list = parseFoodLionList(text)
      if (list.length) {
        setItems(list.map((i) => ({ ...i, quantity: 1, keep: true })))
        setStore('Food Lion')
        setDate(todayISO())
        setFromList(true)
        setNote(`${list.length} things you’ve bought, at today’s prices at your Food Lion (sale prices included). Read for free, no AI used.`)
        return
      }
    }
    setBusy(true)
    setError('')
    try {
      const r = await readReceipt({ images: shots, text: text.trim() || undefined })
      setItems(r.items.map((i) => ({ ...i, keep: true })))
      setStore(r.store || '')
      setDate(r.date || todayISO())
      setNote(r.note || (r.items.length ? '' : 'No items found. Try a sharper photo, flat and well lit.'))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setItems(undefined)
    setShots([])
    setText('')
    setShowText(false)
    setNote('')
    setFromList(false)
  }

  const save = () => {
    if (!items) return
    const s = store.trim() || 'Unknown store'
    const now = Date.now()
    const points: PricePoint[] = items.filter((i) => i.keep && i.price > 0).map((i) => ({
      id: uid(), store: s, name: i.name.trim(), receiptText: i.receiptText, size: i.size?.trim() || undefined,
      price: i.price, regular: i.regular, date, from: fromList || (showText && !shots.length) ? 'order' : 'receipt', createdAt: now,
    }))
    if (points.length) onSave(points)
    reset()
  }

  const setItem = (n: number, patch: Partial<Draft>) => setItems((l) => l?.map((x, i) => (i === n ? { ...x, ...patch } : x)))

  if (items) {
    const kept = items.filter((i) => i.keep).length
    return (
      <section className="receipt-box">
        <div className="receipt-head">
          <label className="field"><span className="kicker">Store</span>
            <input className="input" list="store-names" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Food Lion" /></label>
          <datalist id="store-names">{STORES.map((s) => <option key={s} value={s} />)}</datalist>
          <label className="field"><span className="kicker">Date</span>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        {note && <p className="muted small">{note}</p>}
        <div className="receipt-items">
          {items.map((it, n) => (
            <div key={n} className={'receipt-item' + (it.keep ? '' : ' off')}>
              <input type="checkbox" checked={it.keep} onChange={(e) => setItem(n, { keep: e.target.checked })} aria-label={`Keep ${it.name}`} />
              <div className="ri-text">
                <input className="input" value={it.name} onChange={(e) => setItem(n, { name: e.target.value })} aria-label="Item name" />
                {it.receiptText && <small className="muted">“{it.receiptText}”{it.quantity > 1 ? ` · bought ${it.quantity}` : ''}</small>}
              </div>
              <input className="input ri-size" value={it.size ?? ''} onChange={(e) => setItem(n, { size: e.target.value })} placeholder="size" aria-label="Size" />
              <span className="ri-price">
                <input className="input" inputMode="decimal" defaultValue={it.price.toFixed(2)} aria-label="Price"
                  onBlur={(e) => { const v = parseFloat(e.target.value.replace(/[^0-9.]/g, '')); if (v > 0) setItem(n, { price: Math.round(v * 100) / 100 }) }} />
                {it.regular && <small className="muted">reg {money(it.regular)}</small>}
              </span>
            </div>
          ))}
        </div>
        <div className="row-start">
          <span className="muted small">Untick anything that isn’t food you’d cook with. Prices are per item, after card savings.</span>
          <span className="spacer" />
          <button className="btn ghost" onClick={reset}>Discard</button>
          <button className="btn primary" onClick={save} disabled={!kept}>Save {kept} price{kept === 1 ? '' : 's'}</button>
        </div>
      </section>
    )
  }

  return (
    <form className="receipt-box" onSubmit={read}>
      <div className="receipt-drop">
        {shots.length > 0 && (
          <div className="shot-row">
            {shots.map((s, i) => (
              <div key={i} className="shot-thumb">
                <img src={s} alt={`Receipt photo ${i + 1}`} />
                <button type="button" className="photo-clear" onClick={() => setShots(shots.filter((_, k) => k !== i))}>✕</button>
              </div>
            ))}
          </div>
        )}
        <div className="row-start">
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            {shots.length ? '+ Another photo' : 'Snap or upload a receipt'}
          </button>
          <button type="button" className="link-btn" onClick={() => setShowText(!showText)}>{showText ? 'Hide text box' : 'Or paste an online order / e-receipt'}</button>
          <span className="spacer" />
          <button className="btn primary" disabled={busy || (!shots.length && !text.trim())}>{busy ? 'Reading…' : 'Read receipt'}</button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
        {showText && (
          <textarea className="input" rows={6} value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Paste the item list from an online order, an emailed receipt, or your store account’s purchase history." />
        )}
        {showText && (
          <p className="muted small">
            <b>Food Lion tip:</b> on foodlion.com open <i>Past Purchases</i>, pick <i>All Time</i>, tap <i>Show More</i> until it stops,
            then press Ctrl+A, Ctrl+C and paste here. It imports everything you buy at today’s prices, free.
          </p>
        )}
        <p className="muted small">
          Long receipt? Take it in a couple of photos, top to bottom. Reading one costs about 3–6¢ of AI.
        </p>
        {busy && <p className="clip-status">Reading every line and expanding the abbreviations. About 15 seconds…</p>}
        {error && <p className="loc-error">{error}</p>}
      </div>
    </form>
  )
}

function ManualPrice({ onSave, onCancel }: { onSave: (p: PricePoint) => void; onCancel: () => void }) {
  const [f, setF] = useState({ store: 'Food Lion', name: '', size: '', price: '', date: todayISO() })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const price = parseFloat(f.price.replace(/[^0-9.]/g, ''))
    if (!f.name.trim() || !(price > 0)) return
    onSave({ id: uid(), store: f.store.trim() || 'Unknown store', name: f.name.trim(), size: f.size.trim() || undefined, price: Math.round(price * 100) / 100, date: f.date, from: 'manual', createdAt: Date.now() })
  }
  return (
    <form className="add-place" onSubmit={submit}>
      <div className="grid5">
        <label className="field"><span className="kicker">Store</span><input className="input" list="store-names-m" value={f.store} onChange={(e) => setF({ ...f, store: e.target.value })} /></label>
        <datalist id="store-names-m">{STORES.map((s) => <option key={s} value={s} />)}</datalist>
        <label className="field"><span className="kicker">Item</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="93% lean ground beef" required autoFocus /></label>
        <label className="field"><span className="kicker">Size</span><input className="input" value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} placeholder="1 lb" /></label>
        <label className="field"><span className="kicker">Price $</span><input className="input" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="4.50" required /></label>
        <label className="field"><span className="kicker">Date</span><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
      </div>
      <div className="row-end">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary">Save price</button>
      </div>
    </form>
  )
}
