/**
 * Live grocery prices from the Kroger Public API (Kroger, Harris Teeter, Fred Meyer,
 * Ralphs and the other Kroger-family stores). Uses the official API with the app's
 * client credentials: no user login, read-only product and store data.
 * Needs KROGER_CLIENT_ID and KROGER_CLIENT_SECRET in the environment.
 */

import { passcodeRequired } from './gate.js'

const BASE = 'https://api.kroger.com/v1'

let token: { value: string; expires: number } | null = null

export class KrogerError extends Error {}

async function getToken(): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value
  const id = process.env.KROGER_CLIENT_ID
  const secret = process.env.KROGER_CLIENT_SECRET
  if (!id || !secret) throw new KrogerError('Kroger prices aren’t set up: add KROGER_CLIENT_ID and KROGER_CLIENT_SECRET to .env.local.')
  const res = await fetch(`${BASE}/connect/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=product.compact',
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new KrogerError(res.status === 401 ? 'Kroger rejected the app’s keys. Check them in .env.local.' : `Kroger sign-in failed (${res.status}).`)
  const j = (await res.json()) as { access_token: string; expires_in: number }
  token = { value: j.access_token, expires: Date.now() + j.expires_in * 1000 }
  return token.value
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { Authorization: 'Bearer ' + (await getToken()), Accept: 'application/json' },
    signal: AbortSignal.timeout(12_000),
  })
  if (res.status === 401) token = null
  if (!res.ok) throw new KrogerError(`Kroger didn’t answer (${res.status}). Try again in a minute.`)
  return (await res.json()) as T
}

export interface KrogerStore {
  id: string
  name: string
  address: string
}

export async function findStores(zip: string): Promise<KrogerStore[]> {
  if (!/^\d{5}$/.test(zip)) throw new KrogerError('Enter a 5-digit zip code.')
  const j = await get<{ data?: { locationId: string; name: string; address?: { addressLine1?: string; city?: string; state?: string } }[] }>(
    `/locations?filter.zipCode.near=${zip}&filter.radiusInMiles=25&filter.limit=10`,
  )
  return (j.data ?? []).map((s) => ({
    id: s.locationId,
    name: s.name,
    address: [s.address?.addressLine1, s.address?.city, s.address?.state].filter(Boolean).join(', '),
  }))
}

export interface KrogerMatch {
  description: string
  brand?: string
  size?: string
  regular?: number
  promo?: number
  /** When the sale price ends (ISO date). */
  promoEnds?: string
  /** Nutrition Facts: serving as printed ("2 oz"), servings per package, and that serving's macros. */
  nutrition?: { serving: string; servingsPerPack?: number; calories: number; protein: number; carbs: number; fat: number }
}

/** "16 oz ground beef (8 oz per bowl)" -> "ground beef" */
export function searchTerm(line: string): string {
  return line
    .replace(/\(.*?\)/g, ' ')
    .replace(/\$\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/[\d½¼¾⅓⅔⅛.,/]+/g, ' ')
    .replace(/\b(g|kg|ml|l|oz|fl|lbs?|cups?|tbsp|tsp|tablespoons?|teaspoons?|scoops?|slices?|cloves?|pinch|dash|grams?|of|a|an|large|small|medium|chopped|diced|sliced|minced|to taste|cal|cals|calories|protein)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

type KrogerNutrient = { code?: string; quantity?: number }
type KrogerProduct = {
  description: string; brand?: string
  items?: { size?: string; price?: { regular?: number; promo?: number; expirationDate?: { value: string } } }[]
  nutritionInformation?: { servingSize?: { quantity?: number; unitOfMeasure?: { abbreviation?: string; name?: string } }; servingsPerPackage?: { value?: number }; nutrients?: KrogerNutrient[] }[]
}

/** The product's Nutrition Facts label, from Kroger's own data. */
function label(p: KrogerProduct): KrogerMatch['nutrition'] {
  const n = p.nutritionInformation?.[0]
  const q = n?.servingSize?.quantity
  const u = n?.servingSize?.unitOfMeasure?.abbreviation || n?.servingSize?.unitOfMeasure?.name
  const get = (code: string) => n?.nutrients?.find((x) => x.code === code)?.quantity
  const calories = get('ENER-')
  if (!q || !u || calories === undefined) return undefined
  return { serving: `${q} ${u.toLowerCase()}`, servingsPerPack: n?.servingsPerPackage?.value, calories, protein: get('PRO-') ?? 0, carbs: get('CHO-') ?? 0, fat: get('FAT') ?? 0 }
}

const toMatches = (data: KrogerProduct[]): KrogerMatch[] =>
  data
    .map((p) => {
      const it = p.items?.[0]
      const promo = it?.price?.promo && it.price.promo > 0 && it.price.promo < (it.price.regular ?? Infinity) ? it.price.promo : undefined
      return {
        description: p.description,
        brand: p.brand,
        size: it?.size,
        regular: it?.price?.regular || undefined,
        promo,
        promoEnds: promo ? it?.price?.expirationDate?.value : undefined,
        nutrition: label(p),
      }
    })
    .filter((m) => m.regular)

async function searchOne(term: string, locationId: string, limit = 5): Promise<KrogerMatch[]> {
  if (term.length < 2) return []
  const j = await get<{ data?: KrogerProduct[] }>(
    `/products?filter.term=${encodeURIComponent(term)}&filter.locationId=${encodeURIComponent(locationId)}&filter.limit=${Math.min(50, limit + 4)}`,
  )
  return toMatches(j.data ?? []).slice(0, limit)
}

/** Kroger hands out at most 50 products per request; page through the store with `start`. */
const PAGE = 50
const MAX_START = 250

/** One page of a store's shelf for a search, 50 products at a time (ones without a price there are left out). */
export async function searchShelf(term: string, locationId: string, start = 0): Promise<{ results: KrogerMatch[]; next: number | null }> {
  if (term.length < 2) return { results: [], next: null }
  const from = Math.max(0, Math.min(MAX_START, Math.floor(start)))
  const j = await get<{ data?: KrogerProduct[]; meta?: { pagination?: { total?: number } } }>(
    `/products?filter.term=${encodeURIComponent(term)}&filter.locationId=${encodeURIComponent(locationId)}&filter.limit=${PAGE}&filter.start=${from}`,
  )
  const data = j.data ?? []
  const total = j.meta?.pagination?.total
  const more = data.length === PAGE && (total === undefined || from + PAGE < total) && from + PAGE <= MAX_START
  return { results: toMatches(data), next: more ? from + PAGE : null }
}

export async function lookupPrices(locationId: string, ingredients: string[]): Promise<{ ing: string; term: string; matches: KrogerMatch[] }[]> {
  if (!locationId) throw new KrogerError('Pick a store first.')
  return Promise.all(
    ingredients.slice(0, 30).map(async (ing) => {
      const term = searchTerm(ing)
      return { ing, term, matches: await searchOne(term, locationId).catch(() => []) }
    }),
  )
}

export async function handleKrogerRequest(body: unknown, passcode?: string | null): Promise<{ status: number; json: unknown }> {
  const required = passcodeRequired()
  if (required && passcode !== required) return { status: 401, json: { error: 'This app’s store prices are locked. Enter the passcode in Settings.' } }
  const b = (body ?? {}) as { action?: string; zip?: string; locationId?: string; ingredients?: string[]; term?: string; start?: number }
  try {
    if (b.action === 'stores') return { status: 200, json: { stores: await findStores(String(b.zip ?? '').trim()) } }
    if (b.action === 'search') {
      if (!b.locationId) throw new KrogerError('Pick a store first.')
      return { status: 200, json: await searchShelf(String(b.term ?? '').trim().slice(0, 60), String(b.locationId), Number(b.start) || 0) }
    }
    if (b.action === 'prices') return { status: 200, json: { results: await lookupPrices(String(b.locationId ?? ''), b.ingredients ?? []) } }
    return { status: 400, json: { error: 'Unknown request.' } }
  } catch (e) {
    if (e instanceof KrogerError) return { status: 400, json: { error: e.message } }
    console.error('kroger failed', e)
    return { status: 502, json: { error: 'Couldn’t reach Kroger. Try again in a minute.' } }
  }
}
