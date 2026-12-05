import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { go, useUI } from '../ui'
import type { Idea } from '../types'
import { compressImage } from '../lib/image'
import { importRecipe, tidyIdea } from '../lib/importer'
import type { ImportResult, TidyResult } from '../lib/importer'
import { alignCosts, money, remapCosts, summarize } from '../lib/cost'
import { BUDGET_RECIPES } from '../data/budgetRecipes'
import { CostPanel } from '../components/CostPanel'
import type { UI } from '../ui'
import { uid } from '../lib/nutrition'
import { MacroLine, Photo } from '../components/bits'
import { IconLink } from '../components/icons'

export const SHARE_KEY = 'plate:shared-link'

type Filter = 'all' | 'todo' | 'made'

function ideaFromResult(r: ImportResult, extra: Partial<Idea> = {}): Idea {
  const now = Date.now()
  return {
    id: uid(),
    title: r.title,
    url: r.url,
    source: r.source,
    author: r.author,
    image: r.image,
    summary: r.summary,
    ingredients: r.ingredients,
    steps: r.steps,
    servings: r.servings,
    calories: r.calories,
    protein: r.protein,
    carbs: r.carbs,
    fat: r.fat,
    tags: r.tags,
    incomplete: r.incomplete,
    made: false,
    createdAt: now,
    updatedAt: now,
    ...extra,
  }
}

/** Prices, calories or macros typed somewhere they don't belong (ingredient lines, notes...). */
const INFO = /\$\s*\d|\d\s*(?:k?cals?|kcal|calories)\b|\d\s*g\s*(?:of\s*)?(?:protein|carbs?|fat)\b|\b(?:serves|makes)\s*\d/i
export function looksMessy(i: Pick<Idea, 'ingredients' | 'steps' | 'notes' | 'summary'>): boolean {
  return [...i.ingredients, ...i.steps, i.notes ?? '', i.summary ?? ''].some((t) => INFO.test(t))
}

function applyTidy(idea: Idea, r: TidyResult): Idea {
  return {
    ...idea,
    title: r.title || idea.title, summary: r.summary, ingredients: r.ingredients, steps: r.steps,
    servings: r.servings, calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat,
    tags: r.tags.length ? r.tags : idea.tags, notes: r.notes,
    costs: r.costs.length ? r.costs : remapCosts(r.ingredients, idea.costs, idea.ingredients),
    incomplete: r.ingredients.length ? false : idea.incomplete,
  }
}

/**
 * Sends the clipping off to be tidied and saves the result, with Undo.
 * A plain function (not a hook) so it can finish after the editor closes.
 */
export async function tidyAndSave(idea: Idea, saveIdea: (i: Idea) => void, ui: UI, estimate = false): Promise<void> {
  ui.toast(estimate ? 'Estimating grocery prices…' : 'Sorting what you typed into the right places…')
  try {
    const r = await tidyIdea(idea, estimate)
    saveIdea(applyTidy(idea, r))
    const what = r.changes.length ? r.changes.slice(0, 3).join(', ') : 'Nothing needed moving'
    ui.toast(what.charAt(0).toUpperCase() + what.slice(1) + '.', { label: 'Undo', run: () => saveIdea(idea) })
  } catch (e) {
    ui.toast((e as Error).message)
  }
}

const hasMacros = (i: Idea) => !!(i.calories || i.protein)
const macrosOf = (i: Idea) => ({ calories: i.calories ?? 0, protein: i.protein ?? 0, carbs: i.carbs ?? 0, fat: i.fat ?? 0 })

/** The paste-a-link box, with optional pasted text and screenshot. */
function ClipBox({ onClipped, initialUrl }: { onClipped: (idea: Idea, message: string) => void; initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl ?? '')
  const [more, setMore] = useState(false)
  const [text, setText] = useState('')
  const [shot, setShot] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const started = useRef(false)

  const run = async (override?: string) => {
    const link = (override ?? url).trim()
    if (!link && !text.trim() && !shot) {
      setError('Paste a link, some recipe text, or add a screenshot.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const r = await importRecipe({ url: link || undefined, text: text.trim() || undefined, image: shot })
      onClipped(ideaFromResult(r), r.message)
      setUrl('')
      setText('')
      setShot(undefined)
      setMore(false)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // A link shared into the app (Android share menu) starts importing right away.
  useEffect(() => {
    if (initialUrl && !started.current) {
      started.current = true
      run(initialUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run()
  }

  const pasteFromClipboard = async () => {
    try {
      const t = await navigator.clipboard.readText()
      if (t) setUrl(t.trim())
    } catch {
      setError('Your browser blocked clipboard access. Long-press the box and choose Paste.')
    }
  }

  return (
    <form className="clipbox" onSubmit={submit}>
      <div className="clip-row">
        <input
          className="input big"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste an Instagram, TikTok or recipe link"
          inputMode="url"
        />
        {!url && 'clipboard' in navigator && (
          <button type="button" className="btn ghost" onClick={pasteFromClipboard}>Paste</button>
        )}
        <button className="btn primary" disabled={busy}>{busy ? 'Reading…' : 'Clip it'}</button>
      </div>

      {busy && <p className="clip-status">Reading the post and pulling out the recipe. This takes a few seconds…</p>}
      {error && <p className="loc-error">{error}</p>}

      {more ? (
        <div className="clip-more">
          <label className="field">
            <span className="kicker">Caption or comment with the recipe</span>
            <textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="If the recipe is in the caption or a comment, copy it and paste it here." />
          </label>
          <div className="clip-shot">
            {shot ? (
              <div className="shot-preview">
                <img src={shot} alt="Screenshot to read" />
                <button type="button" className="link-btn" onClick={() => setShot(undefined)}>Remove screenshot</button>
              </div>
            ) : (
              <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>+ Add a screenshot</button>
            )}
            <span className="muted small">Screenshot a recipe card, a comment, or the video frame where the recipe is shown.</span>
            <input ref={fileRef} type="file" accept="image/*" hidden
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (f) setShot(await compressImage(f, 1600, 0.85))
                e.target.value = ''
              }} />
          </div>
        </div>
      ) : (
        <button type="button" className="link-btn small-link" onClick={() => setMore(true)}>
          Recipe in the comments or the video? Paste text or add a screenshot
        </button>
      )}
    </form>
  )
}

export function Ideas() {
  const { ideas, saveIdea } = useStore()
  const ui = useUI()
  const [filter, setFilter] = useState<Filter>('all')
  const [tag, setTag] = useState('')
  const [q, setQ] = useState('')
  const [shared] = useState(() => {
    try {
      const v = sessionStorage.getItem(SHARE_KEY) ?? undefined
      sessionStorage.removeItem(SHARE_KEY)
      return v
    } catch {
      return undefined
    }
  })

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    ideas.forEach((i) => i.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t)
  }, [ideas])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return ideas
      .filter((i) => (filter === 'all' ? true : filter === 'made' ? i.made : !i.made))
      .filter((i) => !tag || i.tags.includes(tag))
      .filter((i) => !needle || [i.title, i.summary, i.source, i.author, ...i.ingredients, ...i.tags].join(' ').toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [ideas, filter, tag, q])

  return (
    <div className="page ideas">
      <header className="page-head">
        <span className="kicker">Recipes to try</span>
        <h1 className="display">Clippings</h1>
        <p className="dek">Saw something good on Instagram or TikTok? Paste the link and it becomes a recipe card you can actually cook from.</p>
      </header>

      <ClipBox
        initialUrl={shared}
        onClipped={(idea, message) => {
          saveIdea(idea)
          ui.toast(idea.incomplete ? 'Clipped. The recipe still needs filling in.' : 'Clipped!')
          go('ideas/' + idea.id)
          if (message) setTimeout(() => ui.toast(message), 2600)
        }}
      />

      <a className="budget-cta" href="#/recipes">
        <span><b>Need cheap meal ideas?</b> Browse {BUDGET_RECIPES.length} Budget Recipes priced per ingredient →</span>
      </a>

      <div className="toolbar">
        <div className="seg small">
          {(['all', 'todo', 'made'] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'todo' ? 'To try' : 'Made it'}
            </button>
          ))}
        </div>
        <input className="input search" placeholder="Search clippings" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn ghost" onClick={() => ui.openIdea()}>+ Write one</button>
        <a className="btn ghost" href="#/prices">My prices</a>
      </div>

      {tags.length > 0 && (
        <div className="chip-row wrap">
          {tags.map((t) => (
            <button key={t} className={'chip' + (tag === t ? ' active' : '')} onClick={() => setTag(tag === t ? '' : t)}>#{t}</button>
          ))}
        </div>
      )}

      {ideas.length === 0 && (
        <div className="empty">
          <p><b>Nothing clipped yet.</b></p>
          <p className="muted">In Instagram or TikTok, tap Share → Copy link, then paste it above. On Android you can also share straight to The Plate once it’s installed.</p>
        </div>
      )}

      <div className="clip-grid">
        {list.map((i) => {
          const sum = summarize(i)
          return (
            <a key={i.id} href={`#/ideas/${i.id}`} className="clip-card">
              <div className="clip-photo-wrap">
                <Photo src={i.image} name={i.title} className="clip-photo" cover />
                {sum.perServing !== undefined && sum.priced > 0 && (
                  <span className="stamp price">{money(sum.perServing)} / serv</span>
                )}
                {i.made && <span className="stamp">Made it</span>}
                {i.incomplete && !i.made && <span className="stamp warn">Needs recipe</span>}
              </div>
              <span className="kicker">{i.source || 'My idea'}{i.author ? ` · ${i.author}` : ''}</span>
              <h3 className="book-title">{i.title}</h3>
              {hasMacros(i) && <MacroLine m={macrosOf(i)} />}
            </a>
          )
        })}
      </div>
    </div>
  )
}

export function IdeaPage({ id }: { id: string }) {
  const { ideas, saveIdea, deleteIdea } = useStore()
  const ui = useUI()
  const idea = ideas.find((i) => i.id === id)
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const [refill, setRefill] = useState(false)
  const [rereading, setRereading] = useState(false)
  const [tidying, setTidying] = useState<false | 'tidy' | 'prices'>(false)

  if (!idea) {
    return (
      <div className="page center">
        <p className="muted">That clipping is gone.</p>
        <a className="btn" href="#/ideas">Back to Clippings</a>
      </div>
    )
  }

  /** Re-imports from the saved link, keeping your notes and "made it" status. */
  const reread = async () => {
    if (!idea.url) return
    setRereading(true)
    try {
      const r = await importRecipe({ url: idea.url })
      saveIdea({
        ...idea,
        title: r.title, source: r.source ?? idea.source, author: r.author ?? idea.author,
        image: r.image ?? idea.image, summary: r.summary,
        ingredients: r.ingredients, steps: r.steps, servings: r.servings,
        calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat,
        tags: [...new Set([...r.tags, ...idea.tags])], incomplete: r.incomplete,
      })
      ui.toast(r.message || 'Updated from the link')
    } catch (e) {
      ui.toast((e as Error).message)
    } finally {
      setRereading(false)
    }
  }

  const tidy = async (estimate: boolean) => {
    setTidying(estimate ? 'prices' : 'tidy')
    await tidyAndSave(idea, saveIdea, ui, estimate)
    setTidying(false)
  }
  const messy = looksMessy(idea)
  const costSum = summarize(idea)
  const alignedCosts = alignCosts(idea.ingredients, idea.costs)

  const madeIt = () => {
    saveIdea({ ...idea, made: true })
    ui.openPage({
      name: idea.title, photo: idea.image, place: 'Homemade',
      calories: idea.calories ?? 0, protein: idea.protein ?? 0, carbs: idea.carbs ?? 0, fat: idea.fat ?? 0,
      notes: idea.url ? `From ${idea.source ?? 'a clipping'}: ${idea.url}` : undefined,
    })
  }

  return (
    <article className="page spread idea-page">
      <a className="link-btn" href="#/ideas">← Clippings</a>
      <div className="spread-grid">
        <div className="spread-photo-wrap">
          <Photo src={idea.image} name={idea.title} className="spread-photo" cover />
        </div>
        <div className="spread-text">
          <span className="kicker">{idea.source || 'My idea'}{idea.author ? ` · ${idea.author}` : ''}</span>
          <h1 className="display spread-title">{idea.title}</h1>
          {idea.summary && <p className="idea-summary">{idea.summary}</p>}
          {costSum.priced > 0 && costSum.perServing !== undefined && (
            <div className="bb-cost-pill inline">
              <strong>{money(costSum.batch)}</strong> <span>recipe</span>
              <span className="bb-slash">/</span>
              <strong>{money(costSum.perServing)}</strong> <span>serving</span>
            </div>
          )}
          {idea.url && (
            <a className="source-link" href={idea.url} target="_blank" rel="noreferrer"><IconLink /> Open the original post</a>
          )}

          {hasMacros(idea) && (
            <>
              <dl className="stat-strip">
                <div><dt>Calories</dt><dd>{Math.round(idea.calories ?? 0)}</dd></div>
                <div><dt>Protein</dt><dd>{Math.round(idea.protein ?? 0)}g</dd></div>
                <div><dt>Carbs</dt><dd>{Math.round(idea.carbs ?? 0)}g</dd></div>
                <div><dt>Fat</dt><dd>{Math.round(idea.fat ?? 0)}g</dd></div>
              </dl>
              <p className="muted small">Per serving{idea.servings ? `, makes ${idea.servings}` : ''}. Estimated unless the post listed it.</p>
            </>
          )}

          {idea.tags.length > 0 && <div className="tag-line">{idea.tags.map((t) => <span key={t}>#{t}</span>)}</div>}

          <div className="spread-actions">
            <button className="btn primary" onClick={madeIt}>{idea.made ? 'Made it again → add to book' : 'I made it → add to book'}</button>
            <button className="btn ghost" onClick={() => ui.openIdea(idea)}>Edit</button>
            {(messy || idea.notes) && (
              <button className="btn ghost" onClick={() => tidy(false)} disabled={!!tidying}>{tidying === 'tidy' ? 'Tidying…' : 'Tidy up'}</button>
            )}
            {idea.url && (
              <button className="btn ghost" onClick={reread} disabled={rereading}>{rereading ? 'Reading…' : 'Read the link again'}</button>
            )}
            <button className="btn ghost danger" onClick={() => { if (confirm('Delete this clipping?')) { deleteIdea(idea.id); go('ideas') } }}>Delete</button>
          </div>
        </div>
      </div>

      {messy && !tidying && (
        <div className="tidy-hint">
          <span>Looks like there are prices or calories typed in with the recipe. Want them sorted into place?</span>
          <button className="btn small primary" onClick={() => tidy(false)}>Tidy up</button>
        </div>
      )}

      {idea.incomplete && (
        <section className="needs">
          <h2 className="section-title">This one still needs the recipe</h2>
          <p className="muted">The post didn’t include the ingredients. Copy the caption or the comment with the recipe, or screenshot it, and add it here.</p>
          {refill ? (
            <ClipBox
              onClipped={(r) => {
                saveIdea({
                  ...idea,
                  title: idea.title === 'Untitled recipe' ? r.title : idea.title,
                  image: idea.image ?? r.image,
                  summary: r.summary || idea.summary,
                  ingredients: r.ingredients, steps: r.steps, servings: r.servings,
                  calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat,
                  tags: [...new Set([...idea.tags, ...r.tags])],
                  incomplete: r.incomplete,
                })
                setRefill(false)
                ui.toast(r.incomplete ? 'Still couldn’t find a recipe in that' : 'Recipe added')
              }}
            />
          ) : (
            <button className="btn" onClick={() => setRefill(true)}>Add the recipe</button>
          )}
        </section>
      )}

      {(idea.ingredients.length > 0 || idea.steps.length > 0) && (
        <div className="recipe-cols">
          {idea.ingredients.length > 0 && (
            <section>
              <h2 className="section-title">Ingredients</h2>
              <ul className="ingredients bb-ing-list">
                {idea.ingredients.map((ing, n) => {
                  const c = alignedCosts[n]
                  const used = c?.price !== undefined ? Math.round(c.price * (c.share ?? 1) * 100) / 100 : undefined
                  return (
                    <li key={n} className={checked.has(n) ? 'done' : ''}>
                      <label>
                        <input type="checkbox" checked={checked.has(n)} onChange={() => {
                          const next = new Set(checked)
                          if (next.has(n)) next.delete(n)
                          else next.add(n)
                          setChecked(next)
                        }} />
                        <span className="bb-ing-text">{ing}</span>
                        {used !== undefined && <span className="bb-ing-cost">{money(used)}</span>}
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {idea.steps.length > 0 && (
            <section>
              <h2 className="section-title">Method</h2>
              <ol className="steps">
                {idea.steps.map((s, n) => <li key={n}>{s}</li>)}
              </ol>
            </section>
          )}
        </div>
      )}

      <CostPanel idea={idea} onEstimate={() => tidy(true)} estimating={tidying === 'prices'} />

      {idea.notes && (
        <section className="idea-notes">
          <h2 className="section-title">Notes</h2>
          <p>{idea.notes}</p>
        </section>
      )}
    </article>
  )
}

const lines = (s: string) => s.split('\n').map((x) => x.replace(/^\s*(?:[-•*]|\d+[.)])\s*/, '').trim()).filter(Boolean)
const numOrUndef = (s: string) => {
  const n = parseFloat(s)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export function IdeaSheet({ draft, onClose }: { draft: Partial<Idea>; onClose: () => void }) {
  const { saveIdea, ideas } = useStore()
  const ui = useUI()
  const existing = !!draft.id && ideas.some((i) => i.id === draft.id)
  const [title, setTitle] = useState(draft.title ?? '')
  const [url, setUrl] = useState(draft.url ?? '')
  const [image, setImage] = useState(draft.image)
  const [summary, setSummary] = useState(draft.summary ?? '')
  const [ingredients, setIngredients] = useState((draft.ingredients ?? []).join('\n'))
  const [steps, setSteps] = useState((draft.steps ?? []).join('\n'))
  const [servings, setServings] = useState(draft.servings?.toString() ?? '')
  const [m, setM] = useState({
    calories: draft.calories?.toString() ?? '', protein: draft.protein?.toString() ?? '',
    carbs: draft.carbs?.toString() ?? '', fat: draft.fat?.toString() ?? '',
  })
  const [tags, setTags] = useState((draft.tags ?? []).join(', '))
  const [notes, setNotes] = useState(draft.notes ?? '')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.classList.add('noscroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('noscroll')
    }
  }, [onClose])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const now = Date.now()
    const ing = lines(ingredients)
    const before = draft.ingredients ?? []
    const idea: Idea = {
      id: draft.id ?? uid(),
      createdAt: draft.createdAt ?? now,
      updatedAt: now,
      made: draft.made ?? false,
      source: draft.source ?? (url ? undefined : 'My idea'),
      author: draft.author,
      title: title.trim(),
      url: url.trim() || undefined,
      image,
      summary: summary.trim() || undefined,
      ingredients: ing,
      steps: lines(steps),
      servings: numOrUndef(servings),
      calories: numOrUndef(m.calories), protein: numOrUndef(m.protein), carbs: numOrUndef(m.carbs), fat: numOrUndef(m.fat),
      tags: tags.split(',').map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean),
      notes: notes.trim() || undefined,
      incomplete: ing.length === 0 ? draft.incomplete : false,
      costs: remapCosts(ing, draft.costs, before),
    }
    saveIdea(idea)
    if (!existing) go('ideas/' + idea.id)
    onClose()
    // Anything typed in "wherever" (prices, calories, servings in the notes) gets filed automatically.
    const notesChanged = (idea.notes ?? '') !== (draft.notes ?? '')
    if (looksMessy(idea) || (notesChanged && idea.notes)) tidyAndSave(idea, saveIdea, ui)
    else ui.toast(existing ? 'Clipping updated' : 'Clipping saved')
  }

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" onSubmit={submit} aria-label="Edit clipping">
        <header className="sheet-head">
          <h2>{existing ? 'Edit clipping' : 'New recipe idea'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="photo-pick" onClick={() => fileRef.current?.click()} role="button" tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}>
          {image ? (
            <>
              <img src={image} alt="" />
              <button type="button" className="photo-clear" onClick={(e) => { e.stopPropagation(); setImage(undefined) }}>Remove photo</button>
            </>
          ) : (
            <div className="photo-empty"><span className="photo-icon">◎</span><span>Add a photo</span></div>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) setImage(await compressImage(f))
          }} />
        </div>

        <label className="field"><span className="kicker">Name</span>
          <input className="input big" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Cookies & cream protein Creami" required autoFocus={!draft.title} /></label>
        <label className="field"><span className="kicker">Link</span>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" inputMode="url" /></label>
        <label className="field"><span className="kicker">What it is</span>
          <input className="input" value={summary} onChange={(e) => setSummary(e.target.value)} /></label>
        <label className="field"><span className="kicker">Ingredients, one per line</span>
          <textarea className="input" rows={6} value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={'1 scoop vanilla protein\n1 cup fairlife milk\n1 tbsp sugar-free pudding mix'} /></label>
        <label className="field"><span className="kicker">Steps, one per line</span>
          <textarea className="input" rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
        <div className="grid5">
          <label className="field"><span className="kicker">Servings</span><input className="input" inputMode="decimal" value={servings} onChange={(e) => setServings(e.target.value)} /></label>
          {(['calories', 'protein', 'carbs', 'fat'] as const).map((k) => (
            <label key={k} className="field"><span className="kicker">{k === 'calories' ? 'Cal / serving' : k + ' g'}</span>
              <input className="input" inputMode="decimal" value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} /></label>
          ))}
        </div>
        <label className="field"><span className="kicker">Tags, comma separated</span>
          <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="ninja creami, dessert, high protein" /></label>
        <label className="field"><span className="kicker">Notes · or just dump everything here</span>
          <textarea className="input" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder={'Write it however you like, e.g.\nmakes 2 bowls\nground beef $4.50 for 1 lb\nwhole thing is 600 cal, 62g protein\nre-spin twice'} /></label>
        <p className="muted small sheet-tip">Prices, calories, servings or steps typed anywhere get sorted into the right place when you save, and removed from where you typed them.</p>

        <footer className="sheet-foot">
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">Save</button>
        </footer>
      </form>
    </div>
  )
}
