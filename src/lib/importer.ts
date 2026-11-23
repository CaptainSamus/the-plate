import { apiHeaders } from './supabase'
import type { Idea, IngredientCost } from '../types'
import { compressImage } from './image'

export interface ImportResult {
  title: string
  url?: string
  source?: string
  author?: string
  image?: string
  summary?: string
  ingredients: string[]
  steps: string[]
  servings?: number
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  tags: string[]
  incomplete: boolean
  message: string
  usedAI: boolean
  usage?: AIUsage
}

export const PASSCODE_KEY = 'plate:import-passcode'
const SPEND_KEY = 'plate:ai-spend'

export interface AIUsage {
  inputTokens: number
  outputTokens: number
  costUsd: number
}

export interface AISpend {
  calls: number
  costUsd: number
  imports: number
  tidies: number
  receipts?: number
  since: number
}

/** Running total of what the AI features have cost on this device. */
export function getSpend(): AISpend | null {
  try {
    const raw = localStorage.getItem(SPEND_KEY)
    return raw ? (JSON.parse(raw) as AISpend) : null
  } catch {
    return null
  }
}

function addSpend(kind: 'import' | 'tidy' | 'receipt' | 'label', u?: AIUsage) {
  if (!u) return
  try {
    const s = getSpend() ?? { calls: 0, costUsd: 0, imports: 0, tidies: 0, since: Date.now() }
    s.calls++
    s.costUsd += u.costUsd
    if (kind === 'import') s.imports++
    else if (kind === 'receipt') s.receipts = (s.receipts ?? 0) + 1
    else s.tidies++
    localStorage.setItem(SPEND_KEY, JSON.stringify(s))
  } catch {
    /* storage blocked: skip the tally */
  }
}

export function resetSpend() {
  try {
    localStorage.removeItem(SPEND_KEY)
  } catch {
    /* ignore */
  }
}

export function getPasscode(): string {
  try {
    return localStorage.getItem(PASSCODE_KEY) ?? ''
  } catch {
    return ''
  }
}

/** Pulls the first http(s) link out of shared text like "Check this out! https://..." */
export function firstUrl(text?: string | null): string | undefined {
  return text?.match(/https?:\/\/[^\s"'<>]+/)?.[0]
}

export async function importRecipe(input: { url?: string; text?: string; image?: string }): Promise<ImportResult> {
  let res: Response
  try {
    res = await fetch('api/import-recipe', {
      method: 'POST',
      headers: await apiHeaders({ 'x-plate-passcode': getPasscode() }),
      body: JSON.stringify(input),
    })
  } catch {
    throw new Error('You’re offline, or the app’s server isn’t reachable. The clipping wasn’t imported.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 404) throw new Error('Recipe import needs the app’s server, which isn’t running here.')
    throw new Error(data?.error || 'Import failed.')
  }
  const result = data as ImportResult
  addSpend('import', result.usage)
  if (result.image) {
    try {
      result.image = await compressImage(result.image, 1200, 0.8)
    } catch {
      result.image = undefined
    }
  }
  return result
}

export interface TidyResult {
  title: string
  summary?: string
  ingredients: string[]
  steps: string[]
  servings?: number
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  tags: string[]
  notes?: string
  costs: IngredientCost[]
  changes: string[]
  usedAI: boolean
  usage?: AIUsage
}

/** Files typed-in prices, macros and servings where they belong (and optionally estimates prices). */
export async function tidyIdea(idea: Idea, estimatePrices = false): Promise<TidyResult> {
  const { title, summary, ingredients, steps, servings, calories, protein, carbs, fat, tags, notes, costs } = idea
  let res: Response
  try {
    res = await fetch('api/tidy-recipe', {
      method: 'POST',
      headers: await apiHeaders({ 'x-plate-passcode': getPasscode() }),
      body: JSON.stringify({ title, summary, ingredients, steps, servings, calories, protein, carbs, fat, tags, notes, costs, estimatePrices }),
    })
  } catch {
    throw new Error('You’re offline, or the app’s server isn’t reachable.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 404) throw new Error('Tidying needs the app’s server, which isn’t running here.')
    throw new Error(data?.error || 'Couldn’t tidy that one.')
  }
  addSpend('tidy', (data as TidyResult).usage)
  return data as TidyResult
}

// ---------- store prices (Kroger family) ----------

export interface KrogerStore {
  id: string
  name: string
  address: string
}

export interface KrogerMatch {
  description: string
  brand?: string
  size?: string
  regular?: number
  promo?: number
  promoEnds?: string
  nutrition?: { serving: string; servingsPerPack?: number; calories: number; protein: number; carbs: number; fat: number }
}

const STORE_KEY = 'plate:kroger-store'

export function getStore(): KrogerStore | null {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    return raw ? (JSON.parse(raw) as KrogerStore) : null
  } catch {
    return null
  }
}

export function setStore(s: KrogerStore | null) {
  try {
    if (s) localStorage.setItem(STORE_KEY, JSON.stringify(s))
    else localStorage.removeItem(STORE_KEY)
  } catch {
    /* storage blocked */
  }
}

async function kroger<T>(body: object): Promise<T> {
  let res: Response
  try {
    res = await fetch('api/kroger', {
      method: 'POST',
      headers: await apiHeaders({ 'x-plate-passcode': getPasscode() }),
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('You’re offline, or the app’s server isn’t reachable.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(res.status === 404 ? 'Store prices need the app’s server, which isn’t running here.' : data?.error || 'Store lookup failed.')
  return data as T
}

export const findStores = (zip: string) => kroger<{ stores: KrogerStore[] }>({ action: 'stores', zip }).then((r) => r.stores)
/** Search one Kroger-family store's shelf by name: exact product names, sizes and today's prices. */
export const searchKroger = (locationId: string, term: string, start = 0) =>
  kroger<{ results: KrogerMatch[]; next: number | null }>({ action: 'search', locationId, term, start })
export const storePrices = (locationId: string, ingredients: string[]) =>
  kroger<{ results: { ing: string; term: string; matches: KrogerMatch[] }[] }>({ action: 'prices', locationId, ingredients }).then((r) => r.results)

// ---------- receipts ----------

export interface ReceiptItem {
  name: string
  receiptText?: string
  size?: string
  price: number
  regular?: number
  quantity: number
}

export interface ReceiptResult {
  store: string
  date?: string
  items: ReceiptItem[]
  note?: string
  usage?: AIUsage
}

export interface LabelScan { serving: string; servingsPerContainer?: string; calories: number; protein: number; carbs: number; fat: number; note?: string; usage?: AIUsage }

/** Reads a Nutrition Facts label from a photo (about 1–2¢). */
export async function readLabel(image: string): Promise<LabelScan> {
  let res: Response
  try {
    res = await fetch('api/read-label', { method: 'POST', headers: await apiHeaders({ 'x-plate-passcode': getPasscode() }), body: JSON.stringify({ image }) })
  } catch {
    throw new Error('You’re offline, or the app’s server isn’t reachable.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(res.status === 404 ? 'Reading labels needs the app’s server, which isn’t running here.' : data?.error || 'Couldn’t read that label.')
  addSpend('label', (data as LabelScan).usage)
  return data as LabelScan
}

export async function readReceipt(input: { images?: string[]; text?: string }): Promise<ReceiptResult> {
  let res: Response
  try {
    res = await fetch('api/read-receipt', {
      method: 'POST',
      headers: await apiHeaders({ 'x-plate-passcode': getPasscode() }),
      body: JSON.stringify(input),
    })
  } catch {
    throw new Error('You’re offline, or the app’s server isn’t reachable.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(res.status === 404 ? 'Reading receipts needs the app’s server, which isn’t running here.' : data?.error || 'Couldn’t read that receipt.')
  addSpend('receipt', (data as ReceiptResult).usage)
  return data as ReceiptResult
}
