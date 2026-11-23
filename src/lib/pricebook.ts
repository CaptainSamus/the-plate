import type { PricePoint } from '../types'

const STOP = new Set([
  'g', 'kg', 'ml', 'l', 'oz', 'fl', 'lb', 'lbs', 'cup', 'cups', 'tbsp', 'tsp', 'tablespoon', 'tablespoons', 'teaspoon', 'teaspoons',
  'scoop', 'scoops', 'slice', 'slices', 'clove', 'cloves', 'pinch', 'dash', 'gram', 'grams', 'of', 'a', 'an', 'the', 'and', 'with',
  'large', 'small', 'medium', 'chopped', 'diced', 'sliced', 'minced', 'fresh', 'per', 'bowl', 'serving', 'pack', 'package', 'bag',
  'value', 'family', 'size', 'count', 'ct', 'pk', 'each', 'food', 'lion', 'great', 'member', 'mark', 'sams', 'club', 'kroger', 'harris', 'teeter',
])

/** Meaningful words, singular, lowercase: "16 oz Ground Beef (8 oz per bowl)" -> ["ground", "beef"] */
export function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .map((w) => (w.length > 3 && w.endsWith('es') && !w.endsWith('ses') ? w.slice(0, -1) : w))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w.length > 1 && !STOP.has(w))
}

/** Words a product implies but doesn't say: hash browns and tots are potatoes. */
function expand(w: string[]): Set<string> {
  const set = new Set(w)
  if (set.has('hash') || set.has('tot') || set.has('frie') || set.has('fry')) set.add('potato')
  if (set.has('chuck') || set.has('sirloin')) set.add('beef')
  return set
}

export interface Scored {
  p: PricePoint
  /** 1 = every word matched; +0.5 when they appear together in order ("egg whites", not "white eggs"). */
  score: number
  /** Confident enough to preselect. */
  sure: boolean
}

/**
 * Prices you paid that look like this ingredient, best match and newest first.
 * The ingredient's main word (the last one: "frozen POTATOES") has to match, so
 * "frozen" alone never pulls in frozen desserts.
 */
export function matchPrices(ingredient: string, book: PricePoint[], limit = 5): Scored[] {
  const want = words(ingredient)
  if (!want.length) return []
  const head = want[want.length - 1]
  const scored = book
    .map((p) => {
      const nameWords = words(p.name + ' ' + (p.receiptText ?? ''))
      const have = expand(nameWords)
      const hits = want.filter((w) => have.has(w)).length
      const phrase = want.length > 1 && (' ' + nameWords.join(' ') + ' ').includes(' ' + want.join(' ') + ' ')
      const score = have.has(head) ? hits / want.length + (phrase ? 0.5 : 0) : 0
      return { p, score, sure: phrase || (want.length === 1 && score === 1) }
    })
    .filter((x) => x.score >= 0.5)
    .sort((a, b) => b.score - a.score || words(a.p.name).length - words(b.p.name).length || b.p.date.localeCompare(a.p.date))
  // One entry per product + store (the newest), so repeats don't crowd the list.
  const seen = new Set<string>()
  const out: Scored[] = []
  for (const x of scored) {
    const k = x.p.store.toLowerCase() + '|' + x.p.name.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(x)
    if (out.length >= limit) break
  }
  return out
}

export const shortDate = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
