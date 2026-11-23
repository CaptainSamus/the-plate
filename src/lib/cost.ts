import type { Idea, IngredientCost } from '../types'

/** How much of a package one batch uses. Shown as a picker on each ingredient. */
export const SHARES: { value: number; label: string }[] = [
  { value: 1, label: 'All of it' },
  { value: 0.75, label: '¾' },
  { value: 0.5, label: 'Half' },
  { value: 1 / 3, label: '⅓' },
  { value: 0.25, label: '¼' },
  { value: 1 / 8, label: '⅛' },
  { value: 1 / 16, label: 'A little' },
  { value: 1 / 40, label: 'A splash / pinch' },
]

export function shareLabel(v: number): string {
  const hit = SHARES.find((s) => Math.abs(s.value - v) < 0.004)
  return hit ? hit.label : `${Math.round(v * 100)}%`
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

/** Costs lined up with the recipe's ingredients (matched by text, then by position). */
export function alignCosts(ingredients: string[], costs: IngredientCost[] = [], previous?: string[]): (IngredientCost | undefined)[] {
  return ingredients.map((ing, i) => {
    const byText = costs.find((c) => norm(c.ing) === norm(ing))
    if (byText) return byText
    // The line was edited: keep the cost that sat at the same place in the old list.
    const old = previous?.[i]
    return old !== undefined ? costs.find((c) => norm(c.ing) === norm(old)) : undefined
  })
}

/** Rebuilds the cost list after the ingredient lines change, keeping what still applies. */
export function remapCosts(ingredients: string[], costs: IngredientCost[] | undefined, previous: string[]): IngredientCost[] | undefined {
  if (!costs?.length) return costs
  const out = alignCosts(ingredients, costs, previous).flatMap((c, i) => (c ? [{ ...c, ing: ingredients[i] }] : []))
  return out.length ? out : undefined
}

export interface CostSummary {
  /** Ingredients that have a price. */
  priced: number
  total: number
  /** What the food that actually goes into one batch is worth. */
  batch: number
  perServing?: number
  /** Cash at the store the first time (skips things you have). */
  shopping: number
  /** Value left over in packages after one batch (things you'd buy now). */
  leftover: number
  servings: number
  /** Ingredients where one batch uses only part of a pricey package that won't keep forever. */
  watch: { ing: string; price: number; share: number }[]
}

export function summarize(idea: Pick<Idea, 'ingredients' | 'costs' | 'servings'>): CostSummary {
  const aligned = alignCosts(idea.ingredients, idea.costs)
  const servings = idea.servings && idea.servings > 0 ? idea.servings : 1
  let batch = 0
  let shopping = 0
  let leftover = 0
  let priced = 0
  const watch: CostSummary['watch'] = []
  aligned.forEach((c, i) => {
    if (!c?.price) return
    priced++
    batch += c.price * c.share
    if (!c.have) {
      shopping += c.price
      leftover += c.price * (1 - c.share)
      // Tiny shares are pantry staples (oil, spices) that last; the waste risk is buying a
      // pricey package to use a quarter of it once.
      if (c.share >= 0.1 && c.share <= 0.34 && c.price >= 4) watch.push({ ing: idea.ingredients[i], price: c.price, share: c.share })
    }
  })
  return {
    priced,
    total: idea.ingredients.length,
    batch,
    perServing: priced ? batch / servings : undefined,
    shopping,
    leftover,
    servings,
    watch,
  }
}

export interface Verdict {
  tone: 'steal' | 'solid' | 'fair' | 'pricey'
  label: string
  line: string
}

/** Plain-English take on whether it's worth making, versus eating out. */
export function verdict(perServing: number, protein?: number): Verdict {
  const takeout = 12 // a typical fast-casual bowl
  const saves = takeout - perServing
  const pro = protein ? ` · ${(protein / perServing).toFixed(1)}g protein per $` : ''
  if (perServing <= 3) return { tone: 'steal', label: 'A steal', line: `About ${money(saves)} less than a takeout bowl${pro}.` }
  if (perServing <= 6) return { tone: 'solid', label: 'Solid value', line: `About ${money(saves)} less than a takeout bowl${pro}.` }
  if (perServing <= 9) return { tone: 'fair', label: 'Fair', line: `Cheaper than takeout, but not by a lot${pro}.` }
  return {
    tone: 'pricey',
    label: 'Pricey to make',
    line: perServing >= takeout ? `Costs about as much as eating out${pro}.` : `Only a little cheaper than eating out${pro}.`,
  }
}

export const money = (n: number) => '$' + (Math.round(n * 100) / 100).toFixed(2)

/** Key words of an ingredient line ("2 tbsp extra virgin olive oil" -> "olive oil"), for spotting it in other recipes. */
export function ingredientKey(line: string): string {
  return norm(line)
    .replace(/\(.*?\)/g, ' ')
    .replace(/[\d½¼¾⅓⅔⅛.,/$-]+/g, ' ')
    .replace(/\b(g|kg|ml|l|oz|lbs?|cups?|tbsp|tsp|tablespoons?|teaspoons?|scoops?|slices?|cloves?|pinch|dash|grams?|of|a|an|large|small|medium|fresh|frozen|chopped|diced|sliced|minced|cal|cals|calories|protein|extra|virgin|lean|ground)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(-2)
    .join(' ')
}

/** Other clippings that use the same ingredient, so a big package isn't wasted. */
export function alsoUsedIn(line: string, self: Idea, all: Idea[]): Idea[] {
  const key = ingredientKey(line)
  if (key.length < 3) return []
  return all.filter((o) => o.id !== self.id && o.ingredients.some((x) => ingredientKey(x) === key || norm(x).includes(key)))
}

/** Weight/volume in ounces from text like "18 oz", "1 lb 12 oz", "1.5 lb", "500 g", "32 fl oz". */
export function toOunces(text?: string): number | undefined {
  if (!text) return undefined
  const t = text.toLowerCase()
  let oz = 0
  let found = false
  const unit = /(\d+(?:\.\d+)?)\s*(lbs?|pounds?|fl\.?\s*oz|oz|ounces?|kg|g|grams?)\b/g
  for (const m of t.matchAll(unit)) {
    const n = parseFloat(m[1])
    const u = m[2]
    found = true
    if (/^lb|^pound/.test(u)) oz += n * 16
    else if (u === 'kg') oz += n * 35.274
    else if (/^g/.test(u)) oz += n / 28.3495
    else oz += n
    if (!/lb|pound/.test(u)) break // "1 lb 12 oz" adds both; anything else is one amount
  }
  return found && oz > 0 ? oz : undefined
}

/**
 * How many packages one batch needs and what share of them it uses, when both amounts
 * are weights we can compare. 18 oz from 1 lb bags -> 2 packs, 56% used.
 */
export function shareFromSizes(ingredientLine: string, packageSize?: string): { share: number; packs: number } | undefined {
  // Use the batch amount, not a "(9 oz per bowl)" note.
  const used = toOunces(ingredientLine.replace(/\(.*?\)/g, ''))
  const pkg = toOunces(packageSize)
  if (!used || !pkg) return undefined
  const packs = Math.max(1, Math.ceil(used / pkg - 0.02))
  return { packs, share: Math.min(1, Math.max(0.01, used / (pkg * packs))) }
}
