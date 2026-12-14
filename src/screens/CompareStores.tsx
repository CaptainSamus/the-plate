import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { GUIDE_CATEGORIES, GUIDE_STORES, PRICE_GUIDE } from '../data/priceGuide'
import type { GuideCategory, GuideItem, StoreOffer } from '../data/priceGuide'
import { money, toOunces } from '../lib/cost'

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

export function CompareStores() {
  const { priceBook } = useStore()
  const [cat, setCat] = useState<GuideCategory | ''>('')
  const [storeFilter, setStoreFilter] = useState('')
  const [brandFilter, setBrandFilter] = useState<'all' | 'store' | 'name'>('all')
  const [metric, setMetric] = useState<Metric>('sticker')
  const [sort, setSort] = useState<SortKey>('savings')
  const [q, setQ] = useState('')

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
        if (!item.match.some((kw) => hay.includes(kw))) continue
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
        const spread = min && max ? Math.round((max.price - min.price) * 100) / 100 : 0
        const pct = min && max && max.price > 0 ? Math.round(((max.price - min.price) / max.price) * 100) : 0
        return { item, offers: sorted, min, max, spread, pct }
      })
      .filter(({ item, offers }) => {
        if (!offers.length) return false
        if (storeFilter && !offers.some((o) => o.store === storeFilter)) return false
        if (!needle) return true
        return (
          item.name.toLowerCase().includes(needle) ||
          item.category.toLowerCase().includes(needle) ||
          offers.some(
            (o) =>
              o.product.toLowerCase().includes(needle) ||
              o.store.toLowerCase().includes(needle),
          )
        )
      })
      .sort((a, b) => {
        if (sort === 'pct') return b.pct - a.pct || b.spread - a.spread
        if (sort === 'cheapest') return (a.min?.price ?? 999) - (b.min?.price ?? 999)
        return b.spread - a.spread
      })
  }, [enriched, cat, storeFilter, brandFilter, metric, sort, q])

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
        <button className={'chip' + (!cat ? ' active' : '')} onClick={() => setCat('')}>All items</button>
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

      {cards.length === 0 ? (
        <div className="empty">
          <p><b>No items match those filters.</b></p>
          <button className="btn ghost" onClick={() => { setQ(''); setCat(''); setStoreFilter(''); setBrandFilter('all') }}>
            Clear filters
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
                  {spread >= 0.25 && (
                    <span className="cmp-save">
                      Save {money(spread)}
                      <small>{pct}% less</small>
                    </span>
                  )}
                </div>

                {min && max && offers.length > 1 && (
                  <div className="cmp-summary">
                    <span className="cmp-win">Cheapest: <b>{min.store}</b> ({money(min.price)})</span>
                    <span className="cmp-lose">Priciest: <b>{max.store}</b> ({money(max.price)})</span>
                  </div>
                )}

                <ul className="cmp-bars">
                  {offers.map((o, idx) => {
                    const val = metric === 'unit' ? (o.unitPrice ?? o.price) : o.price
                    const width = Math.max(10, Math.round((val / maxVal) * 100))
                    const isBest = idx === 0 && offers.length > 1
                    const isWorst = idx === offers.length - 1 && offers.length > 1 && spread >= 0.25
                    const unitStr = fmtUnit(o)
                    return (
                      <li key={`${o.store}-${o.product}-${idx}`} className={isBest ? 'best' : isWorst ? 'worst' : ''}>
                        <div className="cb-top">
                          <span className="cb-store">
                            <b>{o.store}</b>
                            <span className="cb-prod">{o.product}</span>
                            {o.storeBrand && <span className="cb-tag store">Store brand</span>}
                            {o.mine && <span className="cb-tag mine">Your price</span>}
                          </span>
                          <span className="cb-price">
                            <b>{money(o.price)}</b>
                            <small>{o.size}{unitStr ? ` · ${unitStr}` : ''}</small>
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
