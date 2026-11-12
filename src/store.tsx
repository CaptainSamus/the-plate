import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { get, set } from 'idb-keyval'
import type { CustomItem, Goals, Meal, Page } from './types'

export const DEFAULT_GOALS: Goals = { calories: 2000, protein: 150, carbs: 200, fat: 65 }

interface Data {
  meals: Meal[]
  pages: Page[]
  custom: CustomItem[]
  goals: Goals
}

export interface Backup extends Data {
  app: 'the-plate'
  version: 1
  exportedAt: string
}

interface Store extends Data {
  loaded: boolean
  saveMeal: (m: Meal) => void
  deleteMeal: (id: string) => void
  savePage: (p: Page) => void
  deletePage: (id: string) => void
  saveCustom: (c: CustomItem) => void
  deleteCustom: (id: string) => void
  setGoals: (g: Goals) => void
  exportAll: () => Backup
  importAll: (b: Backup) => void
}

const Ctx = createContext<Store | null>(null)

const KEYS = { meals: 'meals', pages: 'pages', custom: 'custom', goals: 'goals' } as const

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id)
  if (i === -1) return [item, ...list]
  const copy = list.slice()
  copy[i] = item
  return copy
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false)
  const [meals, setMeals] = useState<Meal[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [custom, setCustom] = useState<CustomItem[]>([])
  const [goals, setGoalsState] = useState<Goals>(DEFAULT_GOALS)
  const ready = useRef(false)

  useEffect(() => {
    Promise.all([get(KEYS.meals), get(KEYS.pages), get(KEYS.custom), get(KEYS.goals)])
      .then(([m, p, c, g]) => {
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
  useEffect(() => { if (ready.current) set(KEYS.meals, meals) }, [meals])
  useEffect(() => { if (ready.current) set(KEYS.pages, pages) }, [pages])
  useEffect(() => { if (ready.current) set(KEYS.custom, custom) }, [custom])
  useEffect(() => { if (ready.current) set(KEYS.goals, goals) }, [goals])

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

  const exportAll = useCallback(
    (): Backup => ({ app: 'the-plate', version: 1, exportedAt: new Date().toISOString(), meals, pages, custom, goals }),
    [meals, pages, custom, goals],
  )
  const importAll = useCallback((b: Backup) => {
    setMeals(b.meals ?? [])
    setPages(b.pages ?? [])
    setCustom(b.custom ?? [])
    setGoalsState({ ...DEFAULT_GOALS, ...(b.goals ?? {}) })
  }, [])

  const value = useMemo<Store>(
    () => ({
      loaded, meals, pages, custom, goals,
      saveMeal, deleteMeal, savePage, deletePage, saveCustom, deleteCustom, setGoals, exportAll, importAll,
    }),
    [loaded, meals, pages, custom, goals, saveMeal, deleteMeal, savePage, deletePage, saveCustom, deleteCustom, setGoals, exportAll, importAll],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore must be used inside StoreProvider')
  return s
}
