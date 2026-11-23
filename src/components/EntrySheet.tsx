import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useStore } from '../store'
import { useUI } from '../ui'
import type { Draft, Meal, Page, Slot } from '../types'
import { SLOTS } from '../types'
import { compressImage } from '../lib/image'
import { defaultSlot, todayISO, uid } from '../lib/nutrition'
import { Photo, Stars } from './bits'

type Props =
  | { kind: 'meal'; draft: Draft; onClose: () => void }
  | { kind: 'page'; draft: Partial<Page>; onClose: () => void }

const num = (v: string) => {
  const n = parseFloat(v)
  return Number.isFinite(n) && n >= 0 ? n : 0
}
const str = (n?: number) => (n === undefined || n === null ? '' : String(n))

export function EntrySheet(props: Props) {
  const { kind, draft, onClose } = props
  const store = useStore()
  const ui = useUI()
  const isMeal = kind === 'meal'
  const existing = !!draft.id && (isMeal ? store.meals.some((m) => m.id === draft.id) : store.pages.some((p) => p.id === draft.id))

  const [name, setName] = useState(draft.name ?? '')
  const [place, setPlace] = useState(draft.place ?? '')
  const [photo, setPhoto] = useState(draft.photo)
  const [cal, setCal] = useState(str(draft.calories))
  const [pro, setPro] = useState(str(draft.protein))
  const [carb, setCarb] = useState(str(draft.carbs))
  const [fat, setFat] = useState(str(draft.fat))
  const [rating, setRating] = useState(draft.rating ?? 0)
  const [notes, setNotes] = useState(draft.notes ?? '')
  const [slot, setSlot] = useState<Slot>((isMeal && (draft as Draft).slot) || defaultSlot())
  const [pageId, setPageId] = useState(isMeal ? (draft as Draft).pageId : undefined)
  const [addToBook, setAddToBook] = useState(isMeal ? !!(draft as Draft).addToBook : false)
  const [busy, setBusy] = useState(false)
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

  const linkedPage = pageId ? store.pages.find((p) => p.id === pageId) : undefined

  function fillFromPage(p: Page) {
    setName(p.name)
    setPlace(p.place ?? '')
    setPhoto(p.photo)
    setCal(str(p.calories))
    setPro(str(p.protein))
    setCarb(str(p.carbs))
    setFat(str(p.fat))
    setRating(p.rating ?? 0)
    setPageId(p.id)
    setAddToBook(false)
  }

  async function onFile(f?: File) {
    if (!f) return
    setBusy(true)
    try {
      setPhoto(await compressImage(f))
    } catch (e) {
      ui.toast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const now = Date.now()
    const macros = { calories: num(cal), protein: num(pro), carbs: num(carb), fat: num(fat) }
    const base = {
      name: name.trim(),
      place: place.trim() || undefined,
      photo,
      notes: notes.trim() || undefined,
      rating: rating || undefined,
      ...macros,
    }

    if (kind === 'page') {
      store.savePage({ id: draft.id ?? uid(), createdAt: draft.createdAt ?? now, updatedAt: now, ...base })
      ui.toast(existing ? 'Page updated' : 'Added to your book')
      onClose()
      return
    }

    let linkId = pageId
    if (addToBook && !linkId) {
      linkId = uid()
      store.savePage({ id: linkId, createdAt: now, updatedAt: now, ...base })
    }
    const d = draft as Draft
    const meal: Meal = {
      id: d.id ?? uid(),
      date: d.date ?? todayISO(),
      slot,
      createdAt: d.createdAt ?? now,
      updatedAt: now,
      pageId: linkId,
      ...base,
    }
    store.saveMeal(meal)
    ui.toast(existing ? 'Meal updated' : addToBook ? 'Logged and added to your book' : 'Logged')
    onClose()
  }

  function remove() {
    if (!draft.id) return
    const what = isMeal ? 'this meal from your log' : 'this page from your book'
    if (!confirm(`Remove ${what}?`)) return
    if (isMeal) store.deleteMeal(draft.id)
    else {
      store.deletePage(draft.id)
      location.hash = '#/book'
    }
    ui.toast('Removed')
    onClose()
  }

  const title = isMeal ? (existing ? 'Edit meal' : 'Log a meal') : existing ? 'Edit page' : 'New book page'
  const showBookPicker = isMeal && !existing && store.pages.length > 0

  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="sheet" onSubmit={submit} aria-label={title}>
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </header>
        {isMeal && !existing && !draft.name && (
          <a className="bowl-link" href="#/bowls" onClick={onClose}>Making a bowl? Build it in the <b>Bowl Builder</b> and the macros and cost add themselves up →</a>
        )}

        {showBookPicker && (
          <div className="field">
            <span className="kicker">From your book</span>
            <div className="chip-row scroll">
              {store.pages.slice(0, 30).map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className={'chip book-chip' + (pageId === p.id ? ' active' : '')}
                  onClick={() => fillFromPage(p)}
                >
                  <Photo src={p.photo} name={p.name} className="chip-thumb" />
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="photo-pick" onClick={() => fileRef.current?.click()} role="button" tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}>
          {photo ? (
            <>
              <img src={photo} alt="" />
              <button type="button" className="photo-clear" onClick={(e) => { e.stopPropagation(); setPhoto(undefined) }}>
                Remove photo
              </button>
            </>
          ) : (
            <div className="photo-empty">
              <span className="photo-icon">◎</span>
              <span>{busy ? 'Processing…' : 'Add a photo'}</span>
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </div>

        <label className="field">
          <span className="kicker">What was it?</span>
          <input className="input big" value={name} onChange={(e) => setName(e.target.value)} placeholder="Grilled salmon bowl" required autoFocus={!draft.name} />
        </label>

        <label className="field">
          <span className="kicker">Where from?</span>
          <input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Home, Chipotle, Mom’s…" />
        </label>

        {isMeal && (
          <div className="field">
            <span className="kicker">Meal</span>
            <div className="seg">
              {SLOTS.map((s) => (
                <button type="button" key={s} className={slot === s ? 'active' : ''} onClick={() => setSlot(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid4">
          <label className="field"><span className="kicker">Calories</span><input className="input" inputMode="decimal" value={cal} onChange={(e) => setCal(e.target.value)} placeholder="0" /></label>
          <label className="field"><span className="kicker">Protein g</span><input className="input" inputMode="decimal" value={pro} onChange={(e) => setPro(e.target.value)} placeholder="0" /></label>
          <label className="field"><span className="kicker">Carbs g</span><input className="input" inputMode="decimal" value={carb} onChange={(e) => setCarb(e.target.value)} placeholder="0" /></label>
          <label className="field"><span className="kicker">Fat g</span><input className="input" inputMode="decimal" value={fat} onChange={(e) => setFat(e.target.value)} placeholder="0" /></label>
        </div>

        <div className="field">
          <span className="kicker">How good was it?</span>
          <Stars value={rating} onChange={setRating} />
        </div>

        <label className="field">
          <span className="kicker">Notes</span>
          <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Extra salsa, no rice. Would order again." />
        </label>

        {isMeal && (linkedPage ? (
          <p className="linked">From your book: <b>{linkedPage.name}</b></p>
        ) : (
          <label className="toggle">
            <input type="checkbox" checked={addToBook} onChange={(e) => setAddToBook(e.target.checked)} />
            <span className="toggle-ui" />
            <span>
              <b>Add to my book</b>
              <small>Save it as a page so you can find it and eat it again.</small>
            </span>
          </label>
        ))}

        <footer className="sheet-foot">
          {existing && <button type="button" className="btn ghost danger" onClick={remove}>Delete</button>}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={busy}>{existing ? 'Save' : isMeal ? 'Log it' : 'Add page'}</button>
        </footer>
      </form>
    </div>
  )
}
