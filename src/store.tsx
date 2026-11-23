import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { del, get, set } from 'idb-keyval'
import { CloudSync } from './lib/sync'
import type { RemoteChange, Snapshot, SyncStatus } from './lib/sync'
import type { Bowl, BowlIngredient, CustomItem, Goals, Idea, LabelNutrition, Meal, Page, PricePoint, Sandwich, SavedLocation } from './types'

export const DEFAULT_GOALS: Goals = { calories: 2000, protein: 150, carbs: 200, fat: 65 }

interface Data {
  meals: Meal[]
  pages: Page[]
  custom: CustomItem[]
  goals: Goals
  ideas: Idea[]
  /** Your local price overrides, keyed by menu item key. */
  prices: Record<string, number>
  location: SavedLocation | null
  /** Grocery prices you paid, from receipts and orders. */
  priceBook: PricePoint[]
  /** Menu items you saved for later (Lean List keys), newest first. */
  saved: string[]
  /** Bowls you saved from the Bowl Builder. */
  bowls: Bowl[]
  /** Ingredients you added to the Bowl Builder yourself. */
  bowlIngredients: BowlIngredient[]
  /** Sandwiches you priced out in My Prices. */
  sandwiches: Sandwich[]
}

export interface Backup extends Data {
  app: 'the-plate'
  version: 1
  exportedAt: string
}

interface Store extends Data {
  loaded: boolean
  /** Cloud sync for the signed-in account (null when the app runs local-only). */
  sync: { status: SyncStatus; lastSynced: number | null; now: () => void } | null
  saveMeal: (m: Meal) => void
  deleteMeal: (id: string) => void
  savePage: (p: Page) => void
  deletePage: (id: string) => void
  saveCustom: (c: CustomItem) => void
  deleteCustom: (id: string) => void
  setGoals: (g: Goals) => void
  saveIdea: (i: Idea) => void
  deleteIdea: (id: string) => void
  setPrice: (key: string, price: number | null) => void
  setLocation: (l: SavedLocation | null) => void
  addPricePoints: (p: PricePoint[]) => void
  deletePricePoint: (id: string) => void
  /** Puts Nutrition Facts on a store's prices, matched by exact product name. */
  addNutrition: (store: string, byName: Record<string, LabelNutrition>) => void
  toggleSaved: (key: string) => void
  saveBowl: (b: Bowl) => void
  deleteBowl: (id: string) => void
  saveBowlIngredient: (i: BowlIngredient) => void
  deleteBowlIngredient: (id: string) => void
  saveSandwich: (s: Sandwich) => void
  deleteSandwich: (id: string) => void
  exportAll: () => Backup
  importAll: (b: Backup) => void
}

const Ctx = createContext<Store | null>(null)

const LIST_KINDS = ['meals', 'pages', 'custom', 'ideas', 'priceBook', 'bowls', 'bowlIngredients', 'sandwiches'] as const
const ONE_KINDS = ['goals', 'prices', 'location', 'saved'] as const

/** Set once the data made before accounts existed has been given to an account. */
const LEGACY_CLAIMED = 'plate:local-data-claimed'

const KEYS = { meals: 'meals', pages: 'pages', custom: 'custom', goals: 'goals', ideas: 'ideas', prices: 'prices', location: 'location', priceBook: 'pricebook', saved: 'saved', bowls: 'bowls', bowlIngredients: 'bowl-ingredients', sandwiches: 'sandwiches' } as const

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id)
  if (i === -1) return [item, ...list]
  const copy = list.slice()
  copy[i] = item
  return copy
}

export function StoreProvider({ children, userId }: { children: ReactNode; userId?: string }) {
  // Each account gets its own copy on this device.
  const k = (name: string) => (userId ? `u:${userId}:${name}` : name)
  const [loaded, setLoaded] = useState(false)
  const [meals, setMeals] = useState<Meal[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [custom, setCustom] = useState<CustomItem[]>([])
  const [goals, setGoalsState] = useState<Goals>(DEFAULT_GOALS)
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [prices, setPrices] = useState<Record<string, number>>({})
  const [location, setLocationState] = useState<SavedLocation | null>(null)
  const [priceBook, setPriceBook] = useState<PricePoint[]>([])
  const [saved, setSaved] = useState<string[]>([])
  const [bowls, setBowls] = useState<Bowl[]>([])
  const [bowlIngredients, setBowlIngredients] = useState<BowlIngredient[]>([])
  const [sandwiches, setSandwiches] = useState<Sandwich[]>([])
  const ready = useRef(false)

  useEffect(() => {
    const names = [KEYS.meals, KEYS.pages, KEYS.custom, KEYS.goals, KEYS.ideas, KEYS.prices, KEYS.location, KEYS.priceBook, KEYS.saved, KEYS.bowls, KEYS.bowlIngredients, KEYS.sandwiches]
    const load = async () => {
      const mine = await Promise.all(names.map((n) => get(k(n))))
      if (!userId || mine.some((v) => v !== undefined)) return mine
      // First sign-in on this device: the data you made before accounts existed becomes this account's.
      let claimed: string | null = null
      try { claimed = localStorage.getItem(LEGACY_CLAIMED) } catch { /* ignore */ }
      if (claimed) return mine
      const old = await Promise.all(names.map((n) => get(n)))
      try { localStorage.setItem(LEGACY_CLAIMED, userId) } catch { /* ignore */ }
      if (old.some((v) => v !== undefined)) cloud?.preferLocalOnFirstSync()
      return old
    }
    load()
      .then(([m, p, c, g, i, pr, loc, pb, sv, bw, bi, sw]) => {
        if (Array.isArray(sw)) setSandwiches(sw)
        if (Array.isArray(bw)) setBowls(bw)
        if (Array.isArray(bi)) setBowlIngredients(bi)
        if (Array.isArray(sv)) setSaved(sv)
        if (Array.isArray(pb)) setPriceBook(pb)
        if (Array.isArray(i)) setIdeas(i)
        if (pr && typeof pr === 'object') setPrices(pr)
        if (loc && typeof loc === 'object') setLocationState(loc)
        if (Array.isArray(m)) setMeals(m)
        if (Array.isArray(p)) setPages(p)
        if (Array.isArray(c)) setCustom(c)
        if (g && typeof g === 'object') setGoalsState({ ...DEFAULT_GOALS, ...g })
      })
      .catch((e) => console.error('Failed to load saved data', e))
      .finally(() => {
        ready.current = true
        setLoaded(true)
      })
  }, [])

  // Persist each collection whenever it changes (only after the first load,
  // so an empty initial state never overwrites saved data).
  useEffect(() => { if (ready.current) set(k(KEYS.meals), meals) }, [meals])
  useEffect(() => { if (ready.current) set(k(KEYS.pages), pages) }, [pages])
  useEffect(() => { if (ready.current) set(k(KEYS.custom), custom) }, [custom])
  useEffect(() => { if (ready.current) set(k(KEYS.goals), goals) }, [goals])
  useEffect(() => { if (ready.current) set(k(KEYS.ideas), ideas) }, [ideas])
  useEffect(() => { if (ready.current) set(k(KEYS.prices), prices) }, [prices])
  useEffect(() => { if (ready.current) set(k(KEYS.location), location) }, [location])
  useEffect(() => { if (ready.current) set(k(KEYS.priceBook), priceBook) }, [priceBook])
  useEffect(() => { if (ready.current) set(k(KEYS.saved), saved) }, [saved])
  useEffect(() => { if (ready.current) set(k(KEYS.bowls), bowls) }, [bowls])
  useEffect(() => { if (ready.current) set(k(KEYS.bowlIngredients), bowlIngredients) }, [bowlIngredients])
  useEffect(() => { if (ready.current) set(k(KEYS.sandwiches), sandwiches) }, [sandwiches])

  // ---- Cloud sync (signed-in accounts) ----
  const setters = useRef({ setMeals, setPages, setCustom, setIdeas, setPriceBook, setBowls, setBowlIngredients, setSandwiches, setGoalsState, setPrices, setLocationState, setSaved })
  const cloud = useMemo(() => {
    if (!userId) return null
    return new CloudSync(userId, (changes: RemoteChange[]) => {
      const st = setters.current
      const byKind = new Map<string, RemoteChange[]>()
      for (const c of changes) byKind.set(c.kind, [...(byKind.get(c.kind) ?? []), c])
      const mergeList = <T extends { id: string }>(list: T[], cs: RemoteChange[]): T[] => {
        let next = list.slice()
        for (const c of cs) {
          const i = next.findIndex((x) => x.id === c.id)
          if (c.data === null) { if (i !== -1) next = next.filter((x) => x.id !== c.id) }
          else if (i === -1) next = [c.data as T, ...next]
          else next[i] = c.data as T
        }
        return next
      }
      type Setter = (f: (l: { id: string }[]) => { id: string }[]) => void
      const listSetter: Record<string, Setter> = {
        meals: st.setMeals as unknown as Setter, pages: st.setPages as unknown as Setter, custom: st.setCustom as unknown as Setter,
        ideas: st.setIdeas as unknown as Setter, priceBook: st.setPriceBook as unknown as Setter, bowls: st.setBowls as unknown as Setter,
        bowlIngredients: st.setBowlIngredients as unknown as Setter, sandwiches: st.setSandwiches as unknown as Setter,
      }
      for (const [kind, cs] of byKind) {
        if (kind in listSetter) { listSetter[kind]((l) => mergeList(l, cs)); continue }
        const last = cs[cs.length - 1].data as { value?: unknown } | null
        const v = last?.value
        if (kind === 'goals') st.setGoalsState({ ...DEFAULT_GOALS, ...((v as Goals) ?? {}) })
        else if (kind === 'prices') st.setPrices((v as Record<string, number>) ?? {})
        else if (kind === 'location') st.setLocationState((v as SavedLocation) ?? null)
        else if (kind === 'saved') st.setSaved(Array.isArray(v) ? (v as string[]) : [])
      }
    })
  }, [userId])
  const [syncTick, setSyncTick] = useState(0)
  useEffect(() => { if (cloud) return cloud.onChange(() => setSyncTick((t) => t + 1)) }, [cloud])

  // Tell the sync what the data looks like now (it pushes only what changed).
  useEffect(() => {
    if (!cloud || !loaded) return
    const all: Record<string, unknown> = { meals, pages, custom, ideas, priceBook, bowls, bowlIngredients, sandwiches, goals, prices, location, saved }
    const snap: Snapshot = {}
    for (const kind of LIST_KINDS) snap[kind] = Object.fromEntries((all[kind] as { id: string }[]).map((x) => [x.id, x]))
    for (const kind of ONE_KINDS) snap[kind] = all[kind] === null ? {} : { value: { value: all[kind] } }
    cloud.changed(snap)
  }, [cloud, loaded, meals, pages, custom, ideas, priceBook, bowls, bowlIngredients, sandwiches, goals, prices, location, saved])

  // Pick up changes from your other devices when you come back to the app, and every couple of minutes.
  useEffect(() => {
    if (!cloud || !loaded) return
    const onVisible = () => { if (document.visibilityState === 'visible') void cloud.run() }
    const timer = window.setInterval(onVisible, 60_000)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    window.addEventListener('focus', onVisible)
    return () => {
      window.removeEventListener('focus', onVisible)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    }
  }, [cloud, loaded])
  const sync = useMemo(
    () => (cloud ? { status: cloud.status, lastSynced: cloud.lastSynced, now: () => void cloud.run() } : null),
    [cloud, syncTick], // eslint-disable-line react-hooks/exhaustive-deps
  )

  const saveMeal = useCallback((m: Meal) => setMeals((l) => upsert(l, { ...m, updatedAt: Date.now() })), [])
  const deleteMeal = useCallback((id: string) => setMeals((l) => l.filter((x) => x.id !== id)), [])
  const savePage = useCallback((p: Page) => setPages((l) => upsert(l, { ...p, updatedAt: Date.now() })), [])
  const deletePage = useCallback((id: string) => {
    setPages((l) => l.filter((x) => x.id !== id))
    setMeals((l) => l.map((m) => (m.pageId === id ? { ...m, pageId: undefined } : m)))
  }, [])
  const saveCustom = useCallback((c: CustomItem) => setCustom((l) => upsert(l, { ...c, updatedAt: Date.now() })), [])
  const deleteCustom = useCallback((id: string) => setCustom((l) => l.filter((x) => x.id !== id)), [])
  const setGoals = useCallback((g: Goals) => setGoalsState(g), [])
  const saveIdea = useCallback((i: Idea) => setIdeas((l) => upsert(l, { ...i, updatedAt: Date.now() })), [])
  const deleteIdea = useCallback((id: string) => setIdeas((l) => l.filter((x) => x.id !== id)), [])
  const setPrice = useCallback((key: string, price: number | null) => {
    setPrices((p) => {
      const next = { ...p }
      if (price === null) delete next[key]
      else next[key] = price
      return next
    })
  }, [])
  const setLocation = useCallback((l: SavedLocation | null) => setLocationState(l), [])
  const addPricePoints = useCallback((p: PricePoint[]) => setPriceBook((l) => [...p, ...l]), [])
  const saveBowl = useCallback((b: Bowl) => setBowls((l) => upsert(l, { ...b, updatedAt: Date.now() })), [])
  const deleteBowl = useCallback((id: string) => setBowls((l) => l.filter((x) => x.id !== id)), [])
  const saveBowlIngredient = useCallback((i: BowlIngredient) => setBowlIngredients((l) => upsert(l, i)), [])
  const deleteBowlIngredient = useCallback((id: string) => setBowlIngredients((l) => l.filter((x) => x.id !== id)), [])
  const saveSandwich = useCallback((s: Sandwich) => setSandwiches((l) => upsert(l, { ...s, updatedAt: Date.now() })), [])
  const deleteSandwich = useCallback((id: string) => setSandwiches((l) => l.filter((x) => x.id !== id)), [])
  const toggleSaved = useCallback((key: string) => setSaved((l) => (l.includes(key) ? l.filter((k) => k !== key) : [key, ...l])), [])
  const addNutrition = useCallback((store: string, byName: Record<string, LabelNutrition>) => {
    const s = store.toLowerCase()
    setPriceBook((l) => l.map((p) => (p.store.toLowerCase() === s && byName[p.name] ? { ...p, nutrition: byName[p.name] } : p)))
  }, [])
  const deletePricePoint = useCallback((id: string) => setPriceBook((l) => l.filter((x) => x.id !== id)), [])

  const exportAll = useCallback(
    (): Backup => ({ app: 'the-plate', version: 1, exportedAt: new Date().toISOString(), meals, pages, custom, goals, ideas, prices, location, priceBook, saved, bowls, bowlIngredients, sandwiches }),
    [meals, pages, custom, goals, ideas, prices, location, priceBook, saved, bowls, bowlIngredients, sandwiches],
  )
  const importAll = useCallback((b: Backup) => {
    setMeals(b.meals ?? [])
    setPages(b.pages ?? [])
    setCustom(b.custom ?? [])
    setGoalsState({ ...DEFAULT_GOALS, ...(b.goals ?? {}) })
    setIdeas(b.ideas ?? [])
    setPrices(b.prices ?? {})
    setLocationState(b.location ?? null)
    setPriceBook(b.priceBook ?? [])
    setSaved(b.saved ?? [])
    setBowls(b.bowls ?? [])
    setBowlIngredients(b.bowlIngredients ?? [])
    setSandwiches(b.sandwiches ?? [])
  }, [])

  const value = useMemo<Store>(
    () => ({
      loaded, sync, meals, pages, custom, goals, ideas, prices, location, priceBook, saved, toggleSaved,
      bowls, bowlIngredients, saveBowl, deleteBowl, saveBowlIngredient, deleteBowlIngredient, sandwiches, saveSandwich, deleteSandwich,
      saveMeal, deleteMeal, savePage, deletePage, saveCustom, deleteCustom, setGoals,
      saveIdea, deleteIdea, setPrice, setLocation, addPricePoints, deletePricePoint, addNutrition, exportAll, importAll,
    }),
    [loaded, sync, meals, pages, custom, goals, ideas, prices, location, priceBook, saved, toggleSaved, bowls, bowlIngredients, saveBowl, sandwiches, saveSandwich, deleteSandwich,
      deleteBowl, saveBowlIngredient, deleteBowlIngredient, addPricePoints, deletePricePoint, saveMeal, deleteMeal, savePage, deletePage, saveCustom,
      deleteCustom, setGoals, saveIdea, deleteIdea, setPrice, setLocation, exportAll, importAll, addNutrition],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}

/** Removes this account's copy from the device (used when signing out). */
export async function forgetAccountOnDevice(userId: string) {
  await Promise.all([...Object.values(KEYS), 'sync'].map((n) => del(`u:${userId}:${n}`)))
}
