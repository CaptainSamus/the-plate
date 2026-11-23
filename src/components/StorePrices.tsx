import { useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import type { Idea, IngredientCost } from '../types'
import { findStores, getStore, setStore, storePrices } from '../lib/importer'
import type { KrogerMatch, KrogerStore } from '../lib/importer'
import { alignCosts, money, shareFromSizes } from '../lib/cost'
import { matchPrices, shortDate } from '../lib/pricebook'

/** A price option for one ingredient, from Kroger or from your own receipts. */
type Offer = KrogerMatch & { store: string; when?: string }
/**
 * `close` = how many of `matches` are real matches; the rest are other things you could pick.
 * `sure` = the first match fits every word, so it's preselected.
 */
type Found = { ing: string; term: string; matches: Offer[]; close?: number; sure?: boolean }

const short = (name: string) => name.replace(/\s+-\s+.*$/, '')
const today = () => new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const ends = (iso?: string) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '')

/** Fill a recipe's costs from your own receipts, or a nearby Kroger-family store's live prices. */
export function StorePrices({ idea }: { idea: Idea }) {
  const { location, saveIdea, priceBook } = useStore()
  const ui = useUI()
  const [store, setStoreState] = useState<KrogerStore | null>(getStore)
  const [picking, setPicking] = useState(false)
  const [zip, setZip] = useState(location?.zip ?? '')
  const [stores, setStores] = useState<KrogerStore[]>()
  const [found, setFound] = useState<Found[]>()
  const [choice, setChoice] = useState<Record<number, number>>({}) // ingredient index -> match index, -1 = skip
  const [useSale, setUseSale] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const searchStores = async (e?: FormEvent) => {
    e?.preventDefault()
    setBusy(true)
    setError('')
    try {
      const s = await findStores(zip.trim())
      setStores(s)
      if (!s.length) setError('No Kroger-family stores within 25 miles of that zip.')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const pick = (s: KrogerStore) => {
    setStore(s)
    setStoreState(s)
    setPicking(false)
    setStores(undefined)
    setFound(undefined)
  }

  const check = async () => {
    if (!store) return
    setBusy(true)
    setError('')
    try {
      const r = await storePrices(store.id, idea.ingredients)
      setFound(r.map((x) => ({ ...x, matches: x.matches.map((m) => ({ ...m, store: short(store.name) })) })))
      setChoice(Object.fromEntries(r.map((x, i) => [i, x.matches.length ? 0 : -1])))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const mineFound = idea.ingredients.map((ing) => matchPrices(ing, priceBook))
  const mineCount = mineFound.filter((m) => m[0]?.sure).length

  const useMine = () => {
    setError('')
    // Newest price per product, for picking by hand when the words don't match ("potatoes" vs "hash browns").
    const latest = [...priceBook].sort((a, b) => b.date.localeCompare(a.date))
      .filter((p, i, l) => l.findIndex((q) => q.store === p.store && q.name === p.name) === i)
      .sort((a, b) => a.name.localeCompare(b.name))
    const offer = (p: (typeof priceBook)[number]): Offer => ({
      description: p.name, size: p.size, store: p.store, when: shortDate(p.date),
      regular: p.regular ?? p.price, promo: p.regular ? p.price : undefined,
    })
    const r: Found[] = idea.ingredients.map((ing, i) => ({
      ing,
      term: 'your prices',
      close: mineFound[i].length,
      sure: !!mineFound[i][0]?.sure,
      matches: [...mineFound[i].map((x) => x.p), ...latest.filter((p) => !mineFound[i].some((x) => x.p === p))].map(offer),
    }))
    setFound(r)
    setChoice(Object.fromEntries(r.map((x, i) => [i, x.sure ? 0 : -1])))
  }

  const apply = () => {
    if (!found) return
    const aligned = alignCosts(idea.ingredients, idea.costs)
    let n = 0
    const next = idea.ingredients.map((ing, i): IngredientCost | undefined => {
      const old = aligned[i]
      const m = found[i]?.matches[choice[i] ?? -1]
      if (!m?.regular) return old
      n++
      const unit = useSale && m.promo ? m.promo : m.regular
      const fit = shareFromSizes(ing, m.size)
      const packs = fit?.packs ?? 1
      return {
        ...old,
        ing,
        price: Math.round(unit * packs * 100) / 100,
        pkg: [packs > 1 ? `${packs} ×` : '', m.size, '·', m.description].filter(Boolean).join(' '),
        share: fit?.share ?? old?.share ?? 1,
        estimated: undefined,
        source: `${m.store} · ${m.when ?? today()}${useSale && m.promo ? (m.when ? ' · with savings' : ' · sale') : ''}`,
      }
    })
    saveIdea({ ...idea, costs: next.filter((c): c is IngredientCost => !!c && (c.price !== undefined || !!c.have)) })
    setFound(undefined)
    const from = [...new Set(found.flatMap((f, i) => (f.matches[choice[i] ?? -1] ? [f.matches[choice[i]].store] : [])))].join(' & ')
    ui.toast(`Updated ${n} price${n === 1 ? '' : 's'} from ${from || 'the store'}`, { label: 'Undo', run: () => saveIdea(idea) })
  }

  return (
    <div className="store-prices">
      <div className="store-bar mine-bar">
        <span>
          {mineCount
            ? <><b>{mineCount} of {idea.ingredients.length}</b> ingredients are in <a href="#/prices">My Prices</a>.</>
            : priceBook.length
              ? <>Pick from the {priceBook.length} prices in <a href="#/prices">My Prices</a>.</>
              : <>Scan a receipt in <a href="#/prices">My Prices</a> and your real prices show up here.</>}
        </span>
        {priceBook.length > 0 && <button className="btn small primary" onClick={useMine}>Use my prices</button>}
      </div>
      {!store || picking ? (
        <form className="store-pick" onSubmit={searchStores}>
          <span className="kicker">Real prices from a store near you</span>
          <div className="row-start">
            <input className="input zip-input" inputMode="numeric" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value)} placeholder="Zip code" aria-label="Zip code" />
            <button className="btn" disabled={busy}>{busy ? 'Finding…' : 'Find stores'}</button>
            {store && <button type="button" className="btn ghost" onClick={() => setPicking(false)}>Cancel</button>}
          </div>
          <p className="muted small">Kroger and its family of stores (Harris Teeter and others) share live prices, sales included.</p>
          {stores && stores.length > 0 && (
            <ul className="store-list">
              {stores.map((s) => (
                <li key={s.id}><button type="button" className="link-btn" onClick={() => pick(s)}><b>{s.name}</b></button> <span className="muted small">{s.address}</span></li>
              ))}
            </ul>
          )}
        </form>
      ) : (
        <div className="store-bar">
          <span>Prices from <b>{store.name}</b> <button className="link-btn small" onClick={() => setPicking(true)}>Change</button></span>
          <button className="btn small" onClick={check} disabled={busy}>{busy ? 'Checking…' : 'Check prices'}</button>
        </div>
      )}
      {error && <p className="loc-error">{error}</p>}

      {found && (
        <div className="store-review">
          <p className="muted small">Pick the product you’d actually buy for each ingredient. Amounts are matched to the package size where possible.</p>
          {found.map((f, i) => (
            <div key={i} className="store-match">
              <span className="cost-ing">{idea.ingredients[i]}<small>{f.term === 'your prices' ? (f.sure ? 'from My Prices' : 'pick the matching item') : `searched “${f.term}”`}</small></span>
              {f.matches.length ? (
                <select className={'input select' + (f.term === 'your prices' && !f.sure ? ' unmatched' : '')} value={choice[i] ?? -1} onChange={(e) => setChoice({ ...choice, [i]: +e.target.value })}>
                  {f.term === 'your prices' && !f.sure && <option value={-1}>{f.close ? 'Close matches below. Pick one, or leave as is' : 'No match found. Pick one, or leave as is'}</option>}
                  {f.matches.map((m, k) => (
                    <option key={k} value={k}>{f.close !== undefined && k >= f.close ? '· ' : ''}
                      {m.when ? `${m.store}, ${m.when}: ` : ''}{m.description}{m.size ? ` · ${m.size}` : ''} · {m.promo
                        ? m.when ? `${money(m.promo)} paid (reg ${money(m.regular!)})` : `${money(m.promo)} sale till ${ends(m.promoEnds)} (reg ${money(m.regular!)})`
                        : money(m.regular!)}
                    </option>
                  ))}
                  {(f.term !== 'your prices' || f.sure) && <option value={-1}>Don’t change this one</option>}
                </select>
              ) : (
                <span className="muted small">{f.term === 'your prices' ? 'Not in your prices yet' : 'Not found at this store'}</span>
              )}
            </div>
          ))}
          <div className="row-start">
            <label className="check"><input type="checkbox" checked={useSale} onChange={(e) => setUseSale(e.target.checked)} /> Use sale / card-savings prices</label>
            <span className="spacer" />
            <button className="btn ghost" onClick={() => setFound(undefined)}>Cancel</button>
            <button className="btn primary" onClick={apply}>Use these prices</button>
          </div>
        </div>
      )}
    </div>
  )
}
