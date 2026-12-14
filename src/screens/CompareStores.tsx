import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import { GUIDE_CATEGORIES, GUIDE_STORES, PRICE_GUIDE } from '../data/priceGuide'
import type { GuideCategory, GuideItem, StoreOffer } from '../data/priceGuide'
import { money, toOunces } from '../lib/cost'
import { IconHeart } from '../components/icons'

const favKey = (itemId: string, store: string, product: string) => `pg:${itemId}:${store}:${product}`

type SortKey = 'savings' | 'pct' | 'cheapest'
type Metric = 'sticker' | 'unit'

interface OfferRow extends StoreOffer {
  mine?: boolean
  unitPrice?: number
}

function calcUnitPrice(price: number, oz?: number): number | undefined {
  if (!oz || oz <= 0) return undefined
  return price / oz
}

function fmtUnit(o: OfferRow): string | null {
  if (o.unitPrice === undefined) return null
  const u = o.unit ?? 'oz'
  return `${money(o.unitPrice)}/${u}`
}

/** Whole-word phrase match so "milk" never pulls in "milky way" and "cream" doesn't match "creamy". */
function hasPhrase(hay: string, phrase: string): boolean {
  const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b${esc}\\b`, 'i').test(hay)
}

/** Scores how well a Price Guide item matches a search query (0 = no match, higher = better). */
function searchScore(item: GuideItem, offers: OfferRow[], needle: string): number {
  const words = needle.split(/\s+/).filter(Boolean)
  if (!words.length) return 1
  const title = item.name.toLowerCase()
  const cat = item.category.toLowerCase()
  const offerText = offers.map((o) => `${o.store} ${o.product}`).join(' ').toLowerCase()
  const all = `${title} ${cat} ${offerText}`

  // Every search word must appear somewhere in the item or its offers.
  if (!words.every((w) => all.includes(w))) return 0

  let score = 1
  if (hasPhrase(title, needle)) score += 100
  else if (words.every((w) => hasPhrase(title, w))) score += 80
  else if (title.includes(needle)) score += 40
  else if (words.every((w) => hasPhrase(offerText, w))) score += 30
  else if (cat.includes(needle)) score += 20
  return score
}

export function CompareStores() {
  const { priceBook, saved, toggleSaved } = useStore()
  const ui = useUI()
  const [cat, setCat] = useState<GuideCategory | ''>('')
  const [storeFilter, setStoreFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState<'all' | 'store' | 'name'>('all')
  const [onlyFavs, setOnlyFavs] = useState(false)
  const [metric, setMetric] = useState<Metric>('sticker')
  const [sort, setSort] = useState<SortKey>('savings')
  const [q, setQ] = useState('')

  const favSet = useMemo(() => new Set(saved.filter((k) => k.startsWith('pg:'))), [saved])
  const favCount = favSet.size

  const toggleFav = (item: GuideItem, o: OfferRow) => {
    const key = favKey(item.id, o.store, o.product)
    const was = favSet.has(key)
    toggleSaved(key)
    ui.toast(
      was ? `Removed ${o.store} · ${o.product}` : `Favorited ${o.store} · ${o.product} (${money(o.price)})`,
      { label: 'Undo', run: () => toggleSaved(key) },
    )
  }

  // Merge built-in Price Guide items with any matching prices from the user's own My Prices book.
  const enriched = useMemo(() => {
    return PRICE_GUIDE.map((item: GuideItem) => {
      const baseOffers: OfferRow[] = item.offers.map((o) => ({
        ...o,
        unitPrice: calcUnitPrice(o.price, o.oz),
      }))
      const mine: OfferRow[] = []
      for (const p of priceBook) {
        const hay = (p.name + ' ' + (p.receiptText ?? '')).toLowerCase()
        if (item.exclude?.some((bad) => hasPhrase(hay, bad))) continue
        if (!item.match.some((kw) => hasPhrase(hay, kw))) continue
        const oz = toOunces(p.size)
        mine.push({
          store: p.store as OfferRow['store'],
          product: p.name,
          price: p.price,
          size: p.size ?? 'your price',
          oz,
          mine: true,
          unitPrice: calcUnitPrice(p.price, oz),
        })
      }
      const all = [...baseOffers, ...mine]
      return { item, offers: all }
    })
  }, [priceBook])

  // Store Price Index: average price ratio vs each item's cheapest offer (1.00× = cheapest).
  const storeIndex = useMemo(() => {
    const totals = new Map<string, { sumRatio: number; count: number }>()
    for (const { offers } of enriched) {
      if (offers.length < 2) continue
      const best = Math.min(...offers.map((o) => o.price))
      if (best <= 0) continue
      // Take each store's cheapest offer per item so store-brand + name-brand stores aren't penalized twice.
      const byStore = new Map<string, number>()
      for (const o of offers) {
        const prev = byStore.get(o.store)
        if (prev === undefined || o.price < prev) byStore.set(o.store, o.price)
      }
      for (const [store, price] of byStore) {
        const cur = totals.get(store) ?? { sumRatio: 0, count: 0 }
        cur.sumRatio += price / best
        cur.count += 1
        totals.set(store, cur)
      }
    }
    return [...totals.entries()]
      .filter(([store]) => (GUIDE_STORES as string[]).includes(store))
      .map(([store, { sumRatio, count }]) => ({
        store,
        avgRatio: sumRatio / Math.max(1, count),
        count,
      }))
      .sort((a, b) => a.avgRatio - b.avgRatio)
  }, [enriched])

  const maxIndex = storeIndex.length ? Math.max(...storeIndex.map((s) => s.avgRatio)) : 1

  const cards = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return enriched
      .filter(({ item }) => !cat || item.category === cat)
      .map(({ item, offers }) => {
        const filtered = offers.filter((o) => {
          if (brandFilter === 'store' && !o.storeBrand) return false
          if (brandFilter === 'name' && o.storeBrand) return false
          return true
        })
        const sorted = [...filtered].sort((a, b) => {
          if (metric === 'unit') {
            return (a.unitPrice ?? 999) - (b.unitPrice ?? 999)
          }
          return a.price - b.price
        })
        const min = sorted[0]
        const max = sorted[sorted.length - 1]
        const minVal = metric === 'unit' ? (min?.unitPrice ?? min?.price ?? 0) : (min?.price ?? 0)
        const maxVal = metric === 'unit' ? (max?.unitPrice ?? max?.price ?? 0) : (max?.price ?? 0)
        const spread = min && max ? Math.round((maxVal - minVal) * 100) / 100 : 0
        const pct = min && max && maxVal > 0 ? Math.round(((maxVal - minVal) / maxVal) * 100) : 0
        const relevance = needle ? searchScore(item, sorted, needle) : 1
        return { item, offers: sorted, min, max, spread, pct, relevance }
      })
      .filter(({ item, offers, relevance }) => {
        if (!offers.length || relevance === 0) return false
        if (onlyFavs && !offers.some((o) => favSet.has(favKey(item.id, o.store, o.product)))) return false
        if (storeFilter && !offers.some((o) => o.store === storeFilter)) return false
        return true
      })
      .sort((a, b) => {
        if (needle && b.relevance !== a.relevance) return b.relevance - a.relevance
        if (sort === 'pct') return b.pct - a.pct || b.spread - a.spread
        if (sort === 'cheapest') {
          const av = metric === 'unit' ? (a.min?.unitPrice ?? 999) : (a.min?.price ?? 999)
          const bv = metric === 'unit' ? (b.min?.unitPrice ?? 999) : (b.min?.price ?? 999)
          return av - bv
        }
        return b.spread - a.spread
      })
  }, [enriched, cat, storeFilter, brandFilter, onlyFavs, favSet, metric, sort, q])

  const favPicks = useMemo(() => {
    const out: { item: GuideItem; offer: OfferRow }[] = []
    for (const { item, offers } of enriched) {
      for (const o of offers) {
        if (favSet.has(favKey(item.id, o.store, o.product))) out.push({ item, offer: o })
      }
    }
    return out.sort((a, b) => a.offer.store.localeCompare(b.offer.store) || a.offer.price - b.offer.price)
  }, [enriched, favSet])

  return (
    <div className="compare-wrap">
      {/* Store Price Index leaderboard */}
      <section className="store-index">
        <div className="si-head">
          <div>
            <span className="kicker">Store Price Index</span>
            <h2 className="section-title">Cheapest to most expensive stores</h2>
          </div>
          <span className="muted small">Tap a store to filter · based on each store’s best price per item</span>
        </div>
        <div className="si-bars">
          {storeIndex.map((s, idx) => {
            const pct = Math.max(18, Math.round((s.avgRatio / maxIndex) * 100))
            const isLow = idx <= 1
            const isHigh = idx === storeIndex.length - 1
            const active = storeFilter === s.store
            return (
              <button
                key={s.store}
                type="button"
                className={'si-row' + (active ? ' active' : '')}
                onClick={() => setStoreFilter(active ? '' : s.store)}
              >
                <span className="si-store">{s.store}</span>
                <span className="si-track">
                  <span
                    className={'si-fill' + (isLow ? ' low' : isHigh ? ' high' : '')}
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className={'si-mult' + (isLow ? ' low' : isHigh ? ' high' : '')}>
                  {s.avgRatio <= 1.12 ? 'Best value' : `${s.avgRatio.toFixed(1)}×`}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Filters & Search */}
      <div className="toolbar">
        <div className="seg small">
          <button className={sort === 'savings' ? 'active' : ''} onClick={() => setSort('savings')}>Biggest $ gap</button>
          <button className={sort === 'pct' ? 'active' : ''} onClick={() => setSort('pct')}>Biggest % gap</button>
          <button className={sort === 'cheapest' ? 'active' : ''} onClick={() => setSort('cheapest')}>Cheapest</button>
        </div>
        <div className="seg small">
          <button className={brandFilter === 'all' ? 'active' : ''} onClick={() => setBrandFilter('all')}>All brands</button>
          <button className={brandFilter === 'store' ? 'active' : ''} onClick={() => setBrandFilter('store')}>Store brand</button>
          <button className={brandFilter === 'name' ? 'active' : ''} onClick={() => setBrandFilter('name')}>Name brand</button>
        </div>
        <div className="seg small">
          <button className={metric === 'sticker' ? 'active' : ''} onClick={() => setMetric('sticker')}>Sticker $</button>
          <button className={metric === 'unit' ? 'active' : ''} onClick={() => setMetric('unit')}>Per oz / unit</button>
        </div>
        <input
          className="input search"
          placeholder="Search chips, cereal, soda, Earth Fare, Dollar General…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="chip-row wrap">
        <button className={'chip' + (!cat && !onlyFavs ? ' active' : '')} onClick={() => { setCat(''); setOnlyFavs(false) }}>All items</button>
        <button
          className={'chip fav-chip' + (onlyFavs ? ' active' : '')}
          onClick={() => setOnlyFavs((v) => !v)}
        >
          <IconHeart filled={onlyFavs || favCount > 0} /> Favorites{favCount ? ` (${favCount})` : ''}
        </button>
        {GUIDE_CATEGORIES.map((c) => (
          <button key={c} className={'chip' + (cat === c ? ' active' : '')} onClick={() => setCat(cat === c ? '' : c)}>
            {c}
          </button>
        ))}
        {storeFilter && (
          <button className="chip active" onClick={() => setStoreFilter('')}>
            {storeFilter} ✕
          </button>
        )}
      </div>

      {onlyFavs && favPicks.length > 0 && (
        <section className="fav-deals">
          <div className="si-head">
            <span className="kicker">Your favorited best prices</span>
            <span className="muted small">{favPicks.length} saved deal{favPicks.length === 1 ? '' : 's'}</span>
          </div>
          <ul className="fav-deal-list">
            {favPicks.map(({ item, offer }) => {
              const unitStr = fmtUnit(offer)
              return (
                <li key={favKey(item.id, offer.store, offer.product)}>
                  <div className="fd-main">
                    <b>{offer.store}</b>
                    <span>{offer.product}</span>
                    {offer.storeBrand && <span className="cb-tag store">Store brand</span>}
                  </div>
                  <div className="fd-right">
                    <span className="cb-price">
                      <b>{money(offer.price)}</b>
                      <small>{offer.size}{unitStr ? ` · ${unitStr}` : ''}</small>
                    </span>
                    <button
                      type="button"
                      className="fav-heart on"
                      aria-label={`Unfavorite ${offer.product}`}
                      onClick={() => toggleFav(item, offer)}
                    >
                      <IconHeart filled />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {cards.length === 0 ? (
        <div className="empty">
          <p><b>{onlyFavs ? 'No favorites yet.' : 'No items match those filters.'}</b></p>
          {onlyFavs ? (
            <p className="muted">Tap the heart next to any store’s price on a card to save your go-to deal here.</p>
          ) : null}
          <button className="btn ghost" onClick={() => { setQ(''); setCat(''); setStoreFilter(''); setBrandFilter('all'); setOnlyFavs(false) }}>
            {onlyFavs ? 'Browse all items' : 'Clear filters'}
          </button>
        </div>
      ) : (
        <div className="cmp-grid">
          {cards.map(({ item, offers, min, max, spread, pct }) => {
            const maxVal = metric === 'unit'
              ? Math.max(...offers.map((o) => o.unitPrice ?? 0), 0.01)
              : Math.max(...offers.map((o) => o.price), 0.01)
            return (
              <article key={item.id} className="cmp-card">
                <div className="cmp-head">
                  <div>
                    <span className="kicker">{item.category}</span>
                    <h3 className="cmp-title">{item.name}</h3>
                  </div>
                  {spread >= 0.05 && (
                    <span className="cmp-save">
                      {metric === 'unit' ? `${pct}% less` : `Save ${money(spread)}`}
                      <small>{metric === 'unit' ? `per ${min?.unit ?? 'oz'}` : `${pct}% less`}</small>
                    </span>
                  )}
                </div>

                {min && max && offers.length > 1 && (
                  <div className="cmp-summary">
                    <span className="cmp-win">
                      Cheapest: <b>{min.store}</b> ({metric === 'unit' && fmtUnit(min) ? fmtUnit(min) : money(min.price)})
                    </span>
                    <span className="cmp-lose">
                      Priciest: <b>{max.store}</b> ({metric === 'unit' && fmtUnit(max) ? fmtUnit(max) : money(max.price)})
                    </span>
                  </div>
                )}

                <ul className="cmp-bars">
                  {offers.map((o, idx) => {
                    const val = metric === 'unit' ? (o.unitPrice ?? o.price) : o.price
                    const width = Math.max(10, Math.round((val / maxVal) * 100))
                    const isBest = idx === 0 && offers.length > 1
                    const isWorst = idx === offers.length - 1 && offers.length > 1 && spread >= 0.25
                    const unitStr = fmtUnit(o)
                    const isFav = favSet.has(favKey(item.id, o.store, o.product))
                    return (
                      <li key={`${o.store}-${o.product}-${idx}`} className={(isBest ? 'best' : isWorst ? 'worst' : '') + (isFav ? ' faved' : '')}>
                        <div className="cb-top">
                          <button
                            type="button"
                            className={'fav-heart' + (isFav ? ' on' : '')}
                            aria-pressed={isFav}
                            aria-label={isFav ? `Remove ${o.store} ${o.product} from favorites` : `Favorite ${o.store} ${o.product}`}
                            title={isFav ? 'Favorited' : 'Favorite this price'}
                            onClick={() => toggleFav(item, o)}
                          >
                            <IconHeart filled={isFav} />
                          </button>
                          <span className="cb-store">
                            <b>{o.store}</b>
                            <span className="cb-prod">{o.product}</span>
                            {o.storeBrand && <span className="cb-tag store">Store brand</span>}
                            {o.mine && <span className="cb-tag mine">Your price</span>}
                          </span>
                          <span className="cb-price">
                            {metric === 'unit' && unitStr ? (
                              <>
                                <b>{unitStr}</b>
                                <small>{money(o.price)} · {o.size}</small>
                              </>
                            ) : (
                              <>
                                <b>{money(o.price)}</b>
                                <small>{o.size}{unitStr ? ` · ${unitStr}` : ''}</small>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="cb-track">
                          <span className="cb-fill" style={{ width: `${width}%` }} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </article>
            )
          })}
        </div>
      )}

      <p className="fineprint">
        Prices are typical US shelf prices across local chains (store brand vs. name brand). Any matching receipts or prices you add in
        <b> My receipts & prices</b> automatically appear here with a “Your price” badge.
      </p>
    </div>
  )
}
