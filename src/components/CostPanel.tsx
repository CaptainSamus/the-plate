import { useState } from 'react'
import { useStore } from '../store'
import type { Idea, IngredientCost } from '../types'
import { StorePrices } from './StorePrices'
import { SHARES, alignCosts, alsoUsedIn, money, shareLabel, summarize, verdict } from '../lib/cost'

/** "What it costs to make": per serving, per batch, the first shopping trip, and what's left over. */
export function CostPanel({ idea, onEstimate, estimating }: { idea: Idea; onEstimate: () => void; estimating: boolean }) {
  const { ideas, saveIdea } = useStore()
  const [open, setOpen] = useState(false)
  const aligned = alignCosts(idea.ingredients, idea.costs)
  const sum = summarize(idea)
  const v = sum.perServing !== undefined && sum.priced ? verdict(sum.perServing, idea.protein) : null
  const missing = idea.ingredients.length - sum.priced

  const update = (i: number, patch: Partial<IngredientCost>) => {
    const next = aligned.map((c, n) =>
      n === i ? { share: 1, ...c, ...patch, ing: idea.ingredients[n] } : c,
    )
    saveIdea({ ...idea, costs: next.filter((c): c is IngredientCost => !!c && (c.price !== undefined || !!c.have)) })
  }
  const setServings = (n: number) => saveIdea({ ...idea, servings: Math.max(1, n) })

  if (!idea.ingredients.length) return null

  return (
    <section className="cost-panel">
      <div className="cost-head">
        <h2 className="section-title">What it costs to make</h2>
        <div className="servings-step">
          <span className="muted small">Makes</span>
          <button className="icon-btn" onClick={() => setServings(sum.servings - 1)} aria-label="Fewer servings">−</button>
          <b>{sum.servings}</b>
          <button className="icon-btn" onClick={() => setServings(sum.servings + 1)} aria-label="More servings">+</button>
          <span className="muted small">serving{sum.servings === 1 ? '' : 's'}</span>
        </div>
      </div>

      {sum.priced > 0 ? (
        <>
          <dl className="cost-cards">
            <div className="cost-card main">
              <dt>Per serving</dt>
              <dd>{money(sum.perServing!)}</dd>
            </div>
            <div className="cost-card">
              <dt>One batch</dt>
              <dd>{money(sum.batch)}</dd>
              <span>the food that goes in</span>
            </div>
            <div className="cost-card">
              <dt>First shopping trip</dt>
              <dd>{money(sum.shopping)}</dd>
              <span>full packages, minus what you have</span>
            </div>
            <div className="cost-card">
              <dt>Left over</dt>
              <dd>{money(sum.leftover)}</dd>
              <span>{sum.leftover >= 0.5 ? 'stays in your kitchen for next time' : 'nothing much left'}</span>
            </div>
          </dl>
          {v && (
            <p className={'verdict ' + v.tone}>
              <b>{v.label}.</b> {v.line}
              {sum.leftover >= 1 && ` Making it again costs about ${money(sum.batch)} for ${sum.servings}, since you’d already have the rest.`}
            </p>
          )}
          {missing > 0 && (
            <p className="muted small">
              {missing} ingredient{missing === 1 ? ' has' : 's have'} no price yet, so these totals are low.{' '}
              <button className="link-btn" onClick={onEstimate} disabled={estimating}>{estimating ? 'Estimating…' : 'Estimate the rest'}</button>
            </p>
          )}
        </>
      ) : (
        <div className="cost-empty">
          <p>Add what each ingredient costs and The Plate works out the price per serving, your shopping bill, and whether it beats eating out.</p>
          <div className="row-start">
            <button className="btn primary" onClick={onEstimate} disabled={estimating}>{estimating ? 'Estimating prices…' : 'Estimate prices for me'}</button>
            <button className="btn ghost" onClick={() => setOpen(true)}>I’ll type them in</button>
          </div>
        </div>
      )}

      <StorePrices idea={idea} />

      {sum.watch.length > 0 && (
        <ul className="watch-list">
          {sum.watch.map((w) => {
            const others = alsoUsedIn(w.ing, idea, ideas)
            return (
              <li key={w.ing}>
                <b>{w.ing}</b>: one batch uses about {shareLabel(w.share).toLowerCase()} of a {money(w.price)} package.{' '}
                {others.length
                  ? <>Good news: {others.slice(0, 2).map((o, n) => <span key={o.id}>{n ? ' and ' : ''}<a href={`#/ideas/${o.id}`}>{o.title}</a></span>)} {others.length === 1 ? 'uses' : 'use'} it too.</>
                  : 'Worth it if you’ll make this a few times or use it in other meals; otherwise look for a smaller size.'}
              </li>
            )
          })}
        </ul>
      )}

      {(open || sum.priced > 0) && (
        <>
          <button className="link-btn small-link" onClick={() => setOpen(!open)}>{open ? 'Hide ingredient prices' : 'Edit ingredient prices'}</button>
          {open && (
            <div className="cost-table" role="table">
              <div className="cost-row head" role="row">
                <span>Ingredient</span><span>Package price</span><span>One batch uses</span><span>Have it</span>
              </div>
              {idea.ingredients.map((ing, i) => {
                const c = aligned[i]
                const share = c?.share ?? 1
                const others = alsoUsedIn(ing, idea, ideas)
                return (
                  <div key={i} className={'cost-row' + (c?.have ? ' have' : '')} role="row">
                    <span className="cost-ing">
                      {ing}
                      {c?.pkg && <small>{c.pkg}{c.estimated ? ' · est.' : ''}</small>}
                      {c?.source && <small className="src">{c.source}</small>}
                      {!c?.pkg && c?.estimated && <small>est.</small>}
                      {share < 1 && c?.price ? <small>{share > 0.5 ? 'enough for 1 batch, with some left' : `lasts about ${Math.floor(1 / share)} batches`}</small> : null}
                      {others.length > 0 && <small>also in {others.slice(0, 2).map((o) => o.title).join(', ')}</small>}
                    </span>
                    <span className="cost-price">
                      <span>$</span>
                      <input
                        className="input"
                        inputMode="decimal"
                        key={c?.price ?? 'none'}
                        defaultValue={c?.price?.toFixed(2) ?? ''}
                        placeholder="0.00"
                        aria-label={`Price of ${ing}`}
                        onBlur={(e) => {
                          const n = parseFloat(e.target.value.replace(/[^0-9.]/g, ''))
                          const price = Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined
                          if (price !== c?.price) update(i, { price, estimated: undefined })
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                      />
                    </span>
                    <select className="input select" value={String(share)} aria-label={`How much of the package ${ing} uses`}
                      onChange={(e) => update(i, { share: parseFloat(e.target.value) })}>
                      {!SHARES.some((s) => Math.abs(s.value - share) < 0.004) && <option value={String(share)}>{shareLabel(share)}</option>}
                      {SHARES.map((s) => <option key={s.value} value={String(s.value)}>{s.label}</option>)}
                    </select>
                    <label className="cost-have">
                      <input type="checkbox" checked={!!c?.have} onChange={(e) => update(i, { have: e.target.checked || undefined })} />
                      <span className="have-word" aria-hidden="true">Have it</span>
                      <span className="sr-only">I already have {ing}</span>
                    </label>
                  </div>
                )
              })}
              <p className="muted small">
                Package price is what you pay at the store. “One batch uses” is how much of that package goes into this recipe:
                olive oil or spices might be “a splash”, the ground beef “all of it”. Tick “Have it” for things already in your kitchen.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  )
}
