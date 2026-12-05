import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { go, useUI } from '../ui'
import type { Idea } from '../types'
import {
  BUDGET_CATEGORIES,
  BUDGET_RECIPES,
  recipeServingCost,
  recipeTotalCost,
} from '../data/budgetRecipes'
import type { BudgetCategory, BudgetRecipe } from '../data/budgetRecipes'
import { money } from '../lib/cost'
import { defaultSlot, todayISO, uid } from '../lib/nutrition'
import { MacroLine, ScoreBadge } from '../components/bits'

type SortKey = 'cheap' | 'value' | 'fast'
type QuickFilter = 'all' | 'try' | 'under2' | 'protein' | 'quick'

function ideaFromBudget(r: BudgetRecipe): Idea {
  const now = Date.now()
  return {
    id: uid(),
    title: r.title,
    source: 'Budget Recipes',
    summary: r.summary,
    ingredients: r.ingredients.map((x) => x.item),
    steps: r.steps,
    servings: r.servings,
    calories: r.calories,
    protein: r.protein,
    carbs: r.carbs,
    fat: r.fat,
    tags: [...r.tags, r.category.toLowerCase()],
    notes: r.tip,
    costs: r.ingredients.map((x) => ({ ing: x.item, price: x.cost, share: 1, estimated: true })),
    made: false,
    createdAt: now,
    updatedAt: now,
  }
}

export function BudgetRecipes() {
  const { ideas, saveIdea, deleteIdea } = useStore()
  const ui = useUI()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<BudgetCategory | ''>('')
  const [quick, setQuick] = useState<QuickFilter>('all')
  const [sort, setSort] = useState<SortKey>('cheap')

  const savedByTitle = useMemo(() => {
    const map = new Map<string, Idea>()
    for (const i of ideas) map.set(i.title.toLowerCase(), i)
    return map
  }, [ideas])

  const tryCount = useMemo(
    () => BUDGET_RECIPES.filter((r) => {
      const hit = savedByTitle.get(r.title.toLowerCase())
      return !!hit && !hit.made
    }).length,
    [savedByTitle],
  )

  const toggleTry = (r: BudgetRecipe) => {
    const existing = savedByTitle.get(r.title.toLowerCase())
    if (existing && !existing.made) {
      deleteIdea(existing.id)
      ui.toast(`Removed “${r.title}” from To Try`, { label: 'Undo', run: () => saveIdea(existing) })
    } else if (existing && existing.made) {
      saveIdea({ ...existing, made: false })
      ui.toast(`Marked “${r.title}” as Need to try`)
    } else {
      saveIdea(ideaFromBudget(r))
      ui.toast(`Added “${r.title}” to Need to try!`)
    }
  }

  const avgServing = useMemo(() => {
    const sum = BUDGET_RECIPES.reduce((s, r) => s + recipeServingCost(r), 0)
    return sum / BUDGET_RECIPES.length
  }, [])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return BUDGET_RECIPES
      .filter((r) => !cat || r.category === cat)
      .filter((r) => {
        if (quick === 'try') {
          const hit = savedByTitle.get(r.title.toLowerCase())
          return !!hit && !hit.made
        }
        if (quick === 'under2') return recipeServingCost(r) <= 2
        if (quick === 'protein') return r.protein >= 30
        if (quick === 'quick') return r.prepMin + r.cookMin <= 30
        return true
      })
      .filter(
        (r) =>
          !needle ||
          [r.title, r.summary, r.category, ...r.tags, ...r.ingredients.map((i) => i.item)]
            .join(' ')
            .toLowerCase()
            .includes(needle),
      )
      .sort((a, b) => {
        if (sort === 'value') {
          const va = a.protein / Math.max(0.01, recipeServingCost(a))
          const vb = b.protein / Math.max(0.01, recipeServingCost(b))
          return vb - va
        }
        if (sort === 'fast') return a.prepMin + a.cookMin - (b.prepMin + b.cookMin)
        return recipeServingCost(a) - recipeServingCost(b)
      })
  }, [q, cat, quick, sort, savedByTitle])

  return (
    <div className="page budget-page">
      <header className="page-head">
        <span className="kicker">Cheap meals · priced by ingredient</span>
        <h1 className="display">Budget Recipes</h1>
        <p className="dek">
          {BUDGET_RECIPES.length} everyday recipes priced down to the penny—averaging{' '}
          <b>{money(avgServing)}</b> per serving. Tap any recipe for the full cost breakdown, or save it to Clippings.
        </p>
      </header>

      <div className="toolbar">
        <div className="seg small">
          <button className={sort === 'cheap' ? 'active' : ''} onClick={() => setSort('cheap')}>Cheapest</button>
          <button className={sort === 'value' ? 'active' : ''} onClick={() => setSort('value')}>Protein / $</button>
          <button className={sort === 'fast' ? 'active' : ''} onClick={() => setSort('fast')}>Fastest</button>
        </div>
        <input
          className="input search"
          placeholder="Search chicken, beef, pasta, casserole…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <a className="btn ghost" href="#/ideas">My Clippings</a>
      </div>

      <div className="chip-row wrap">
        {(
          [
            ['all', 'All'],
            ['try', tryCount ? `Need to try (${tryCount})` : 'Need to try'],
            ['under2', 'Under $2 / serv'],
            ['protein', '30g+ protein'],
            ['quick', '30 min or less'],
          ] as [QuickFilter, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            className={'chip' + (quick === id ? ' active' : '')}
            onClick={() => setQuick(quick === id && id !== 'all' ? 'all' : id)}
          >
            {label}
          </button>
        ))}
        <span className="chip-sep" aria-hidden="true" />
        {BUDGET_CATEGORIES.map((c) => (
          <button
            key={c}
            className={'chip' + (cat === c ? ' active' : '')}
            onClick={() => setCat(cat === c ? '' : c)}
          >
            {c}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p><b>No budget recipes match those filters.</b></p>
          <button className="btn ghost" onClick={() => { setQ(''); setCat(''); setQuick('all') }}>Clear filters</button>
        </div>
      ) : (
        <div className="budget-grid">
          {list.map((r) => {
            const total = recipeTotalCost(r)
            const per = recipeServingCost(r)
            const pPerDollar = per > 0 ? r.protein / per : 0
            const hit = savedByTitle.get(r.title.toLowerCase())
            const toTry = !!hit && !hit.made
            return (
              <article key={r.id} className="budget-card">
                <a href={`#/recipes/${r.id}`} className="bc-link">
                  <div className="bc-price-bar">
                    <span className="bc-serving">{money(per)}<small>/ serving</small></span>
                    <span className="bc-total">{money(total)} recipe</span>
                  </div>
                  <span className="kicker">
                    {r.category} · {r.prepMin + r.cookMin} min · {r.servings} servings
                  </span>
                  <h3 className="bc-title">{r.title}</h3>
                  <p className="bc-summary">{r.summary}</p>
                </a>
                <div className="bc-foot">
                  <MacroLine m={r} />
                  <span className="bc-value">{pPerDollar.toFixed(0)}g protein / $</span>
                </div>
                <div className="bc-actions">
                  <button
                    type="button"
                    className={'btn small try-btn' + (toTry ? ' on' : ' ghost')}
                    aria-pressed={toTry}
                    onClick={() => toggleTry(r)}
                  >
                    {toTry ? '✓ Need to try' : '+ Need to try this'}
                  </button>
                  <a href={`#/recipes/${r.id}`} className="link-btn small-link">View recipe →</a>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function BudgetRecipePage({ id }: { id: string }) {
  const { ideas, saveIdea, deleteIdea } = useStore()
  const ui = useUI()
  const recipe = BUDGET_RECIPES.find((r) => r.id === id)
  const [scale, setScale] = useState<0.5 | 1 | 2>(1)
  const [checked, setChecked] = useState<Set<number>>(new Set())

  if (!recipe) {
    return (
      <div className="page center">
        <p className="muted">That recipe wasn’t found.</p>
        <a className="btn" href="#/recipes">Back to Recipes</a>
      </div>
    )
  }

  const baseTotal = recipeTotalCost(recipe)
  const perServing = recipeServingCost(recipe)
  const scaledTotal = Math.round(baseTotal * scale * 100) / 100
  const scaledServings = Math.max(1, Math.round(recipe.servings * scale * 10) / 10)
  const pPerDollar = perServing > 0 ? recipe.protein / perServing : 0
  const existing = ideas.find((i) => i.title.toLowerCase() === recipe.title.toLowerCase())
  const toTry = !!existing && !existing.made

  const logServing = () => {
    ui.openLog({
      name: recipe.title,
      place: 'Homemade',
      calories: recipe.calories,
      protein: recipe.protein,
      carbs: recipe.carbs,
      fat: recipe.fat,
      notes: `Budget Recipe · about ${money(perServing)} per serving (${money(baseTotal)} recipe)`,
      date: todayISO(),
      slot: defaultSlot(),
    })
  }

  const toggleNeedToTry = (r: BudgetRecipe) => {
    if (existing && !existing.made) {
      deleteIdea(existing.id)
      ui.toast(`Removed “${r.title}” from Need to try`, { label: 'Undo', run: () => saveIdea(existing) })
    } else if (existing && existing.made) {
      saveIdea({ ...existing, made: false })
      ui.toast(`Marked “${r.title}” as Need to try`)
    } else {
      saveIdea(ideaFromBudget(r))
      ui.toast(`Added “${r.title}” to Need to try!`)
    }
  }

  return (
    <article className="page budget-detail">
      <a className="link-btn" href="#/recipes">← Recipes</a>

      <header className="bb-card-head">
        <span className="kicker">{recipe.category} · Budget Recipe</span>
        <h1 className="display">{recipe.title}</h1>
        <p className="dek">{recipe.summary}</p>

        {/* Budget Bytes–style Cost & Time banner */}
        <div className="bb-banner">
          <div className="bb-cost-pill">
            <strong>{money(scaledTotal)}</strong> <span>recipe</span>
            <span className="bb-slash">/</span>
            <strong>{money(perServing)}</strong> <span>serving</span>
          </div>
          <div className="bb-times">
            <span><b>Prep</b> {recipe.prepMin}m</span>
            <span><b>Cook</b> {recipe.cookMin}m</span>
            <span><b>Total</b> {recipe.prepMin + recipe.cookMin}m</span>
            <span><b>Yield</b> {scaledServings} serv</span>
          </div>
          <div className="seg small" aria-label="Scale recipe">
            {([0.5, 1, 2] as const).map((s) => (
              <button key={s} className={scale === s ? 'active' : ''} onClick={() => setScale(s)}>
                {s === 0.5 ? '½×' : `${s}×`}
              </button>
            ))}
          </div>
        </div>

        <dl className="stat-strip">
          <div><dt>Calories</dt><dd>{recipe.calories}</dd></div>
          <div><dt>Protein</dt><dd>{recipe.protein}g</dd></div>
          <div><dt>Carbs</dt><dd>{recipe.carbs}g</dd></div>
          <div><dt>Fat</dt><dd>{recipe.fat}g</dd></div>
        </dl>

        <div className="bowl-meta">
          <ScoreBadge m={recipe} />
          <span className="muted small">
            {pPerDollar.toFixed(1)}g protein per $ · {Math.round(recipe.calories / Math.max(0.01, perServing))} cal per $
          </span>
        </div>

        <div className="spread-actions">
          <button className="btn primary" onClick={logServing}>Log a serving</button>
          <button
            className={'btn try-btn' + (toTry ? ' on' : '')}
            aria-pressed={toTry}
            onClick={() => toggleNeedToTry(recipe)}
          >
            {toTry ? '✓ On my To Try list' : '+ Need to try this'}
          </button>
          {existing && (
            <button className="btn ghost" onClick={() => go('ideas/' + existing.id)}>Customize prices</button>
          )}
        </div>
      </header>

      <div className="recipe-cols bb-body">
        <section>
          <div className="bb-sec-head">
            <h2 className="section-title">Ingredients</h2>
            <span className="muted small">{scale === 1 ? '1× batch' : scale === 0.5 ? '½× batch' : '2× batch'}</span>
          </div>
          <ul className="ingredients bb-ing-list">
            {recipe.ingredients.map((ing, n) => {
              const c = Math.round(ing.cost * scale * 100) / 100
              return (
                <li key={n} className={checked.has(n) ? 'done' : ''}>
                  <label>
                    <input
                      type="checkbox"
                      checked={checked.has(n)}
                      onChange={() => {
                        const next = new Set(checked)
                        if (next.has(n)) next.delete(n)
                        else next.add(n)
                        setChecked(next)
                      }}
                    />
                    <span className="bb-ing-text">{ing.item}</span>
                    <span className="bb-ing-cost">{money(c)}</span>
                  </label>
                </li>
              )
            })}
          </ul>
          <div className="bb-ing-total">
            <span>Estimated total ({scaledServings} servings)</span>
            <b>{money(scaledTotal)} · {money(perServing)} / serv</b>
          </div>
        </section>

        <section>
          <h2 className="section-title">Instructions</h2>
          <ol className="steps">
            {recipe.steps.map((s, n) => <li key={n}>{s}</li>)}
          </ol>
          {recipe.tip && (
            <div className="bb-tip">
              <span className="kicker">Budget tip</span>
              <p>{recipe.tip}</p>
            </div>
          )}
        </section>
      </div>
    </article>
  )
}
