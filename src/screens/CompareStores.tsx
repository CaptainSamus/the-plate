import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import { GUIDE_CATEGORIES, GUIDE_STORES, PRICE_LISTINGS } from '../data/priceGuide'
import type { GuideCategory } from '../data/priceGuide'
import { money, toOunces } from '../lib/cost'
import { IconHeart } from '../components/icons'

type SortKey = 'smart' | 'cheapest' | 'unit' | 'gap'
type ViewMode = 'all' | 'matched' | 'favs' | 'mine'

interface OfferRow {
  store: string
  product: string
  price: number
  size: string
  oz?: number
  unit?: string
  unitPrice?: number
  storeBrand?: boolean
  mine?: boolean
}

interface ProductCard {
  id: string
  title: string
  category: GuideCategory
  offers: OfferRow[]
  tokens: Set<string>
  hasMine: boolean
}

const NOISE = new Set([
  'the', 'and', 'with', 'for', 'of', 'in', 'a', 'an', 'oz', 'lb', 'lbs', 'ct', 'pk', 'pack',
  'fl', 'ml', 'l', 'g', 'kg', 'bag', 'box', 'can', 'jar', 'tub', 'pint', 'bottle', 'btl',
  'food', 'lion', 'great', 'value', 'clover', 'valley', 'kroger', 'harris', 'teeter',
  'walmart', 'dollar', 'tree', 'general', 'earth', 'fare', 'store', 'brand', 'original',
  'classic', 'regular', 'size', 'family', 'party', 'plus', 'select', 'per', 'each',
])

function tokenize(s: string): Set<string> {
  const words = s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/\b\d+(?:\.\d+)?\s*(?:oz|lb|lbs|ct|pk|fl|ml|l|g)\b/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w.length > 1 && !NOISE.has(w))
  return new Set(words)
}

/**
 * Very strict similarity check: returns true ONLY when two product names are
 * the same product or a very close match (never lumps different brands/flavors together).
 */
function isVeryCloseMatch(a: Set<string>, b: Set<string>): boolean {
  if (a.size < 2 || b.size < 2) return false
  let overlap = 0
  for (const w of a) if (b.has(w)) overlap++
  if (overlap < 2) return false
  const minSize = Math.min(a.size, b.size)
  const maxSize = Math.max(a.size, b.size)
  // Both high containment AND high Jaccard so a generic 2-word name never swallows a specific 5-word product.
  const containment = overlap / minSize
  const jaccard = overlap / (a.size + b.size - overlap)
  return containment >= 0.8 && jaccard >= 0.65 && maxSize - minSize <= 2
}

function calcUnitPrice(price: number, oz?: number): number | undefined {
  if (!oz || oz <= 0) return undefined
  return price / oz
}

function fmtUnit(o: OfferRow): string | null {
  if (o.unitPrice === undefined) return null
  return `${money(o.unitPrice)}/${o.unit ?? 'oz'}`
}

const favKey = (cardId: string, store: string, product: string) => `pg:${cardId}:${store}:${product}`

function hasWholeWord(hay: string, word: string): boolean {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\b${esc}\\b`, 'i').test(hay)
}

function searchRelevance(card: ProductCard, needle: string): number {
  const words = needle.split(/\s+/).filter(Boolean)
  if (!words.length) return 1
  const title = card.title.toLowerCase()
  const offerText = card.offers.map((o) => `${o.store} ${o.product}`).join(' ').toLowerCase()
  const hay = `${title} ${card.category.toLowerCase()} ${offerText}`

  if (!words.every((w) => hay.includes(w))) return 0

  let score = 1
  if (words.every((w) => hasWholeWord(title, w))) score += 100
  else if (title.includes(needle)) score += 60
  else if (words.every((w) => hasWholeWord(offerText, w))) score += 45
  else if (words.some((w) => hasWholeWord(title, w))) score += 30
  return score
}

export function CompareStores() {
  const { priceBook, saved, toggleSaved } = useStore()
  const ui = useUI()
  const [cat, setCat] = useState<GuideCategory | ''>('')
  const [storeFilter, setStoreFilter] = useState('')
  const [view, setView] = useState<ViewMode>('all')
  const [sort, setSort] = useState<SortKey>('smart')
  const [q, setQ] = useState('')

  const favSet = useMemo(() => new Set(saved.filter((k) => k.startsWith('pg:'))), [saved])
  const favCount = favSet.size

  const toggleFav = (card: ProductCard, o: OfferRow) => {
    const key = favKey(card.id, o.store, o.product)
    const was = favSet.has(key)
    toggleSaved(key)
    ui.toast(
      was ? `Removed ${o.store} · ${o.product}` : `Favorited ${o.store} · ${o.product} (${money(o.price)})`,
      { label: 'Undo', run: () => toggleSaved(key) },
    )
  }

  // Build individual product cards from built-in listings + user's own My Prices items.
  // Only exact / very close matches merge into multi-store cards; everything else stays its own card.
  const allCards = useMemo(() => {
    const byKey = new Map<string, ProductCard>()
    for (const l of PRICE_LISTINGS) {
      let card = byKey.get(l.groupKey)
      if (!card) {
        card = {
          id: l.groupKey,
          title: l.title,
          category: l.category,
          offers: [],
          tokens: tokenize(l.title),
          hasMine: false,
        }
        byKey.set(l.groupKey, card)
      }
      card.offers.push({
        store: l.store,
        product: l.product,
        price: l.price,
        size: l.size,
        oz: l.oz,
        unit: l.unit,
        unitPrice: calcUnitPrice(l.price, l.oz),
        storeBrand: l.storeBrand,
      })
    }

    const list = [...byKey.values()]

    // Dedupe user's priceBook to newest price per (store + product name)
    const newestMine = new Map<string, typeof priceBook[number]>()
    for (const p of priceBook) {
      const k = `${p.store.toLowerCase()}|${p.name.toLowerCase()}`
      const prev = newestMine.get(k)
      if (!prev || p.date > prev.date) newestMine.set(k, p)
    }

    for (const p of newestMine.values()) {
      const tokens = tokenize(p.name)
      const oz = toOunces(p.size)
      const offer: OfferRow = {
        store: p.store,
        product: p.name,
        price: p.price,
        size: p.size ?? '1 item',
        oz,
        unitPrice: calcUnitPrice(p.price, oz),
        mine: true,
      }

      // Only merge if it's a VERY CLOSE match to an existing card
      const match = list.find((c) => isVeryCloseMatch(c.tokens, tokens))
      if (match) {
        // If that store already has a built-in estimate on this card, replace it with the user's real price
        const existingIdx = match.offers.findIndex((o) => o.store.toLowerCase() === p.store.toLowerCase() && !o.mine)
        if (existingIdx !== -1) match.offers[existingIdx] = offer
        else match.offers.push(offer)
        match.hasMine = true
      } else {
        list.push({
          id: 'my-' + p.id,
          title: p.name,
          category: 'My Receipts',
          offers: [offer],
          tokens,
          hasMine: true,
        })
      }
    }

    return list
  }, [priceBook])

  const matchedCount = useMemo(
    () => allCards.filter((c) => new Set(c.offers.map((o) => o.store)).size >= 2).length,
    [allCards],
  )
  const mineCount = useMemo(() => allCards.filter((c) => c.hasMine).length, [allCards])

  // Store Price Index: computed ONLY from multi-store exact matches so it's apples-to-apples.
  const storeIndex = useMemo(() => {
    const totals = new Map<string, { sumRatio: number; count: number }>()
    for (const card of allCards) {
      if (card.offers.length < 2) continue
      const best = Math.min(...card.offers.map((o) => o.price))
      if (best <= 0) continue
      for (const o of card.offers) {
        if (!(GUIDE_STORES as string[]).includes(o.store)) continue
        const cur = totals.get(o.store) ?? { sumRatio: 0, count: 0 }
        cur.sumRatio += o.price / best
        cur.count += 1
        totals.set(o.store, cur)
      }
    }
    return [...totals.entries()]
      .map(([store, { sumRatio, count }]) => ({ store, avgRatio: sumRatio / Math.max(1, count), count }))
      .sort((a, b) => a.avgRatio - b.avgRatio)
  }, [allCards])

  const maxIndex = storeIndex.length ? Math.max(...storeIndex.map((s) => s.avgRatio)) : 1

  const cards = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const byUnit = sort === 'unit'

    return allCards
      .filter((c) => !cat || c.category === cat)
      .map((card) => {
        const sortedOffers = [...card.offers].sort((a, b) =>
          byUnit ? (a.unitPrice ?? 999) - (b.unitPrice ?? 999) || a.price - b.price : a.price - b.price,
        )
        const storeCount = new Set(sortedOffers.map((o) => o.store)).size
        const min = sortedOffers[0]
        const max = sortedOffers[sortedOffers.length - 1]
        const spread = storeCount >= 2 && min && max ? Math.round((max.price - min.price) * 100) / 100 : 0
        const pct = storeCount >= 2 && min && max && max.price > 0 ? Math.round(((max.price - min.price) / max.price) * 100) : 0
        const relevance = needle ? searchRelevance(card, needle) : 1
        return { card, offers: sortedOffers, storeCount, min, max, spread, pct, relevance }
      })
      .filter(({ card, offers, storeCount, relevance }) => {
        if (!offers.length || relevance === 0) return false
        if (view === 'matched' && storeCount < 2) return false
        if (view === 'mine' && !card.hasMine) return false
        if (view === 'favs' && !offers.some((o) => favSet.has(favKey(card.id, o.store, o.product)))) return false
        if (storeFilter && !offers.some((o) => o.store === storeFilter)) return false
        return true
      })
      .sort((a, b) => {
        if (needle && b.relevance !== a.relevance) return b.relevance - a.relevance
        if (sort === 'cheapest') return (a.min?.price ?? 999) - (b.min?.price ?? 999)
        if (sort === 'unit') return (a.min?.unitPrice ?? 999) - (b.min?.unitPrice ?? 999)
        if (sort === 'gap') return b.spread - a.spread || b.storeCount - a.storeCount
        // Smart: multi-store matches with biggest savings first, then alphabetical/price
        if ((b.storeCount >= 2 ? 1 : 0) !== (a.storeCount >= 2 ? 1 : 0)) return b.storeCount >= 2 ? 1 : -1
        return b.spread - a.spread || (a.min?.price ?? 999) - (b.min?.price ?? 999)
      })
  }, [allCards, cat, storeFilter, view, sort, q, favSet])

  const favPicks = useMemo(() => {
    const out: { card: ProductCard; offer: OfferRow }[] = []
    for (const card of allCards) {
      for (const o of card.offers) {
        if (favSet.has(favKey(card.id, o.store, o.product))) out.push({ card, offer: o })
      }
    }
    return out.sort((a, b) => a.offer.store.localeCompare(b.offer.store) || a.offer.price - b.offer.price)
  }, [allCards, favSet])

  return (
    <div className="compare-wrap">
      {/* Store Price Index leaderboard */}
      {storeIndex.length > 0 && (
        <section className="store-index">
          <div className="si-head">
            <div>
              <span className="kicker">Exact-match Store Index</span>
              <h2 className="section-title">Cheapest to most expensive stores</h2>
            </div>
            <span className="muted small">Tap a store to filter · compares identical items only</span>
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
                    <span className={'si-fill' + (isLow ? ' low' : isHigh ? ' high' : '')} style={{ width: `${pct}%` }} />
                  </span>
                  <span className={'si-mult' + (isLow ? ' low' : isHigh ? ' high' : '')}>
                    {s.avgRatio <= 1.08 ? 'Cheapest' : `${s.avgRatio.toFixed(1)}×`}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* Search & Sort */}
      <div className="toolbar">
        <div className="seg small">
          <button className={sort === 'smart' ? 'active' : ''} onClick={() => setSort('smart')}>Best matches</button>
          <button className={sort === 'cheapest' ? 'active' : ''} onClick={() => setSort('cheapest')}>Cheapest $</button>
          <button className={sort === 'unit' ? 'active' : ''} onClick={() => setSort('unit')}>Cheapest / oz</button>
          <button className={sort === 'gap' ? 'active' : ''} onClick={() => setSort('gap')}>Biggest gap</button>
        </div>
        <input
          className="input search"
          placeholder="Search Tillamook, Halo Top, Doritos, Froot Loops, Monster…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {/* View & Category Chips */}
      <div className="chip-row wrap">
        <button className={'chip' + (view === 'all' && !cat ? ' active' : '')} onClick={() => { setView('all'); setCat('') }}>
          All ({allCards.length})
        </button>
        <button className={'chip match-chip' + (view === 'matched' ? ' active' : '')} onClick={() => setView(view === 'matched' ? 'all' : 'matched')}>
          ⇄ Matched ({matchedCount})
        </button>
        <button className={'chip fav-chip' + (view === 'favs' ? ' active' : '')} onClick={() => setView(view === 'favs' ? 'all' : 'favs')}>
          <IconHeart filled={view === 'favs' || favCount > 0} /> Favorites{favCount ? ` (${favCount})` : ''}
        </button>
        {mineCount > 0 && (
          <button className={'chip' + (view === 'mine' ? ' active' : '')} onClick={() => setView(view === 'mine' ? 'all' : 'mine')}>
            My receipts ({mineCount})
          </button>
        )}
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

      {view === 'favs' && favPicks.length > 0 && (
        <section className="fav-deals">
          <div className="si-head">
            <span className="kicker">Your favorited best prices</span>
            <span className="muted small">{favPicks.length} saved deal{favPicks.length === 1 ? '' : 's'}</span>
          </div>
          <ul className="fav-deal-list">
            {favPicks.map(({ card, offer }) => {
              const unitStr = fmtUnit(offer)
              return (
                <li key={favKey(card.id, offer.store, offer.product)}>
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
                      onClick={() => toggleFav(card, offer)}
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
          <p><b>{view === 'favs' ? 'No favorites yet.' : 'No matching items found.'}</b></p>
          {view === 'favs' && <p className="muted">Tap the heart next to any store’s price to save your best deal here.</p>}
          <button className="btn ghost" onClick={() => { setQ(''); setCat(''); setStoreFilter(''); setView('all') }}>
            Show all items
          </button>
        </div>
      ) : (
        <div className="cmp-grid">
          {cards.map(({ card, offers, storeCount, min, max, spread, pct }) => {
            const isMatched = storeCount >= 2
            const byUnit = sort === 'unit'
            const maxVal = byUnit
              ? Math.max(...offers.map((o) => o.unitPrice ?? 0), 0.01)
              : Math.max(...offers.map((o) => o.price), 0.01)
            return (
              <article key={card.id} className={'cmp-card' + (isMatched ? ' matched' : ' single')}>
                <div className="cmp-head">
                  <div>
                    <div className="cmp-kicker-row">
                      <span className="kicker">{card.category}</span>
                      {isMatched && (
                        <span className="match-badge" title={`Matched at ${storeCount} stores`}>
                          ⇄ {storeCount} stores
                        </span>
                      )}
                    </div>
                    <h3 className="cmp-title">{card.title}</h3>
                  </div>
                  {isMatched && spread >= 0.15 && (
                    <span className="cmp-save">
                      Save {money(spread)}
                      <small>{pct}% less</small>
                    </span>
                  )}
                </div>

                {isMatched && min && max && (
                  <div className="cmp-summary">
                    <span className="cmp-win">Cheapest: <b>{min.store}</b> ({money(min.price)})</span>
                    <span className="cmp-lose">Priciest: <b>{max.store}</b> ({money(max.price)})</span>
                  </div>
                )}

                <ul className="cmp-bars">
                  {offers.map((o, idx) => {
                    const val = byUnit ? (o.unitPrice ?? o.price) : o.price
                    const width = Math.max(12, Math.round((val / maxVal) * 100))
                    const isBest = isMatched && idx === 0
                    const isWorst = isMatched && idx === offers.length - 1 && spread >= 0.15
                    const unitStr = fmtUnit(o)
                    const isFav = favSet.has(favKey(card.id, o.store, o.product))
                    return (
                      <li key={`${o.store}-${o.product}-${idx}`} className={(isBest ? 'best' : isWorst ? 'worst' : '') + (isFav ? ' faved' : '')}>
                        <div className="cb-top">
                          <button
                            type="button"
                            className={'fav-heart' + (isFav ? ' on' : '')}
                            aria-pressed={isFav}
                            aria-label={isFav ? `Remove ${o.store} ${o.product} from favorites` : `Favorite ${o.store} ${o.product}`}
                            title={isFav ? 'Favorited' : 'Favorite this price'}
                            onClick={() => toggleFav(card, o)}
                          >
                            <IconHeart filled={isFav} />
                          </button>
                          <span className="cb-store">
                            <b>{o.store}</b>
                            {o.product.toLowerCase() !== card.title.toLowerCase() && (
                              <span className="cb-prod">{o.product}</span>
                            )}
                            {o.storeBrand && <span className="cb-tag store">Store brand</span>}
                            {o.mine && <span className="cb-tag mine">Your price</span>}
                          </span>
                          <span className="cb-price">
                            {byUnit && unitStr ? (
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
                        {isMatched && (
                          <div className="cb-track">
                            <span className="cb-fill" style={{ width: `${width}%` }} />
                          </div>
                        )}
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
        Every item stays separate unless it’s the exact same product (or a very close match) at another store — matched items get a <b>⇄ stores</b> badge.
        Your own receipts from <b>My receipts & prices</b> show up here automatically.
      </p>
    </div>
  )
}
