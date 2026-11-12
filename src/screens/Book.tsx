import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { go, useUI } from '../ui'
import type { Page } from '../types'
import { defaultSlot, fmtShortDate, leanScore, todayISO } from '../lib/nutrition'
import { MacroLine, Photo, ScoreBadge, Stars } from '../components/bits'

type Sort = 'newest' | 'rated' | 'eaten' | 'lean'

function useEatenCounts() {
  const { meals } = useStore()
  return useMemo(() => {
    const counts = new Map<string, { n: number; last: string }>()
    for (const m of meals) {
      if (!m.pageId) continue
      const c = counts.get(m.pageId) ?? { n: 0, last: '' }
      c.n++
      if (m.date > c.last) c.last = m.date
      counts.set(m.pageId, c)
    }
    return counts
  }, [meals])
}

export function Book() {
  const { pages } = useStore()
  const ui = useUI()
  const counts = useEatenCounts()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('newest')

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const filtered = pages.filter(
      (p) => !needle || p.name.toLowerCase().includes(needle) || (p.place ?? '').toLowerCase().includes(needle) || (p.notes ?? '').toLowerCase().includes(needle),
    )
    const by: Record<Sort, (a: Page, b: Page) => number> = {
      newest: (a, b) => b.createdAt - a.createdAt,
      rated: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
      eaten: (a, b) => (counts.get(b.id)?.n ?? 0) - (counts.get(a.id)?.n ?? 0),
      lean: (a, b) => leanScore(b) - leanScore(a),
    }
    return filtered.sort(by[sort])
  }, [pages, q, sort, counts])

  return (
    <div className="page book">
      <header className="page-head">
        <span className="kicker">The collection</span>
        <h1 className="display">My Book</h1>
        <p className="dek">
          {pages.length === 0
            ? 'Every meal you love, kept like a page in a magazine. Log a meal and tick “Add to my book”, or start a page here.'
            : `${pages.length} page${pages.length === 1 ? '' : 's'} of meals you know you like.`}
        </p>
      </header>

      <div className="toolbar">
        <input className="input search" placeholder="Search your book" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="rated">Best rated</option>
          <option value="eaten">Most eaten</option>
          <option value="lean">Leanest</option>
        </select>
        <button className="btn primary" onClick={() => ui.openPage()}>+ New page</button>
      </div>

      {list.length === 0 && pages.length > 0 && <p className="muted center">Nothing matches “{q}”.</p>}

      <div className="book-grid">
        {list.map((p, i) => (
          <a key={p.id} href={`#/book/${p.id}`} className={'book-card' + (i === 0 && !q ? ' feature' : '')}>
            <Photo src={p.photo} name={p.name} className="book-photo" cover />
            <div className="book-card-body">
              <span className="kicker">{p.place || 'Homemade'}</span>
              <h3 className="book-title">{p.name}</h3>
              <MacroLine m={p} />
              <div className="book-meta">
                {!!p.rating && <Stars value={p.rating} size="sm" />}
                {counts.get(p.id) && <span className="muted small">Eaten {counts.get(p.id)!.n}×</span>}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}

export function BookPage({ id }: { id: string }) {
  const { pages } = useStore()
  const ui = useUI()
  const counts = useEatenCounts()
  const ordered = useMemo(() => pages.slice().sort((a, b) => a.createdAt - b.createdAt), [pages])
  const idx = ordered.findIndex((p) => p.id === id)
  const p = ordered[idx]

  if (!p) {
    return (
      <div className="page center">
        <p className="muted">That page isn’t in your book.</p>
        <a className="btn" href="#/book">Back to the book</a>
      </div>
    )
  }
  const prev = ordered[idx - 1]
  const next = ordered[idx + 1]
  const eaten = counts.get(p.id)

  return (
    <article className="page spread">
      <a className="link-btn" href="#/book">← My Book</a>
      <div className="spread-grid">
        <div className="spread-photo-wrap">
          <Photo src={p.photo} name={p.name} className="spread-photo" cover />
          <span className="folio">p. {String(idx + 1).padStart(2, '0')}</span>
        </div>
        <div className="spread-text">
          <span className="kicker">{p.place || 'Homemade'}</span>
          <h1 className="display spread-title">{p.name}</h1>
          {!!p.rating && <Stars value={p.rating} />}

          <dl className="stat-strip">
            <div><dt>Calories</dt><dd>{Math.round(p.calories)}</dd></div>
            <div><dt>Protein</dt><dd>{Math.round(p.protein)}g</dd></div>
            <div><dt>Carbs</dt><dd>{Math.round(p.carbs)}g</dd></div>
            <div><dt>Fat</dt><dd>{Math.round(p.fat)}g</dd></div>
          </dl>
          <ScoreBadge m={p} />

          {p.notes ? <p className="dropcap">{p.notes}</p> : <p className="muted">No notes yet. Edit the page to write what makes it good.</p>}

          <p className="muted small">
            {eaten ? `Eaten ${eaten.n} time${eaten.n === 1 ? '' : 's'}, most recently ${fmtShortDate(eaten.last)}.` : 'Not logged yet.'}
          </p>

          <div className="spread-actions">
            <button
              className="btn primary"
              onClick={() =>
                ui.openLog({
                  name: p.name, place: p.place, photo: p.photo, calories: p.calories, protein: p.protein,
                  carbs: p.carbs, fat: p.fat, rating: p.rating, pageId: p.id, date: todayISO(), slot: defaultSlot(),
                })
              }
            >
              Eat this again
            </button>
            <button className="btn ghost" onClick={() => ui.openPage(p)}>Edit page</button>
          </div>
        </div>
      </div>
      <nav className="page-turn">
        {prev ? <button className="link-btn" onClick={() => go('book/' + prev.id)}>← {prev.name}</button> : <span />}
        {next ? <button className="link-btn" onClick={() => go('book/' + next.id)}>{next.name} →</button> : <span />}
      </nav>
    </article>
  )
}
