/**
 * "Tidy up": takes a clipping where the user dumped info anywhere (prices and
 * calories typed into ingredient lines, servings and macros in the notes...) and
 * files each piece where it belongs, removing it from where it was typed.
 * Optionally estimates grocery prices for ingredients that have none.
 *
 * Uses Claude when a key is set; otherwise a rule-based pass handles the common
 * "Ground beef $4.50 - 8oz - 340 cal 46g protein" style.
 */
import { passcodeRequired } from './gate.js'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { usageOf } from './usage.js'
import type { AIUsage } from './usage.js'

export interface TidyCost {
  ing: string
  price?: number
  pkg?: string
  share: number
  have?: boolean
  estimated?: boolean
}

export interface TidyInput {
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
  costs?: TidyCost[]
  /** Fill in typical grocery prices for ingredients without one. */
  estimatePrices?: boolean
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
  costs: TidyCost[]
  /** What was moved, in plain words. */
  changes: string[]
  usedAI: boolean
  usage?: AIUsage
}

export class TidyError extends Error {}

// ---------- rules ----------

const PRICE = /\$\s*(\d+(?:\.\d{1,2})?)|(\d+(?:\.\d{1,2})?)\s*(?:dollars|bucks)\b/i
const CAL = /(\d{1,4}(?:\.\d)?)\s*(?:k?cals?|kcal|calories)\b/i
const MACRO = (word: string) => new RegExp(`(\\d{1,3}(?:\\.\\d)?)\\s*g(?:rams)?\\s*(?:of\\s*)?${word}`, 'i')
const PRO = MACRO('protein')
const CARB = MACRO('carb')
const FAT = MACRO('fats?\\b')
const SERVES = /(?:serves|servings?|makes|for|yields?)\s*:?\s*(\d{1,2})\b|(\d{1,2})\s*(?:servings|bowls|portions|plates|meals)\b/i

function stripInfo(line: string): string {
  return line
    .replace(new RegExp(PRICE.source, 'gi'), ' ')
    .replace(new RegExp(CAL.source, 'gi'), ' ')
    .replace(new RegExp(PRO.source, 'gi'), ' ')
    .replace(new RegExp(CARB.source, 'gi'), ' ')
    .replace(new RegExp(FAT.source, 'gi'), ' ')
    .replace(/\s[-–—|,:]+(?=\s|$)/g, ' ')
    .replace(/^[-–—|,:\s]+|[-–—|,:\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** "Ground Beef 8oz" -> "8 oz ground beef" */
function amountFirst(line: string): string {
  const m = line.match(/^(.*?)\s+(\d+(?:\.\d+)?\s*(?:oz|g|lbs?|ml|cups?|tbsp|tsp|scoops?|slices?|eggs?)\b\.?)\s*$/i)
  if (!m) return line
  const amt = m[2].replace(/(\d)\s*([a-z])/i, '$1 $2')
  return `${amt} ${m[1].toLowerCase()}`
}

function num(re: RegExp, s: string): number | undefined {
  const m = s.match(re)
  if (!m) return undefined
  const v = parseFloat(m[1] ?? m[2])
  return Number.isFinite(v) ? v : undefined
}

function ruleTidy(input: TidyInput): TidyResult {
  const changes: string[] = []
  const costs: TidyCost[] = [...(input.costs ?? [])]
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 }
  let gotMacros = false
  let servings = input.servings

  const take = (line: string): { clean: string; price?: number } => {
    const price = num(PRICE, line)
    const c = num(CAL, line), p = num(PRO, line), cb = num(CARB, line), f = num(FAT, line)
    if (c !== undefined || p !== undefined) gotMacros = true
    totals.calories += c ?? 0
    totals.protein += p ?? 0
    totals.carbs += cb ?? 0
    totals.fat += f ?? 0
    return { clean: amountFirst(stripInfo(line)), price }
  }

  const ingredients: string[] = []
  for (const raw of input.ingredients) {
    const { clean, price } = take(raw)
    if (!clean) continue
    ingredients.push(clean)
    const old = costs.find((c) => c.ing === raw)
    if (old) old.ing = clean
    if (price !== undefined) {
      const i = costs.findIndex((c) => c.ing === clean)
      const cost = { ing: clean, price, share: 1 }
      if (i >= 0) costs[i] = { ...costs[i], ...cost }
      else costs.push(cost)
    }
  }
  if (gotMacros) changes.push('moved calories and protein out of the ingredient lines')
  if (costs.some((c) => c.price !== undefined)) changes.push('filed the prices under “What it costs”')

  // Notes: pull out servings, overall macros and priced ingredient lines; keep the rest.
  const keep: string[] = []
  let noteMacros: Partial<typeof totals> | undefined
  for (const line of (input.notes ?? '').split('\n')) {
    const t = line.trim()
    if (!t) continue
    const s = num(SERVES, t)
    if (s && t.length < 60 && !PRICE.test(t)) {
      servings = s
      changes.push(`set servings to ${s}`)
      continue
    }
    if (PRICE.test(t) && t.length < 90) {
      const { clean, price } = take(t)
      if (clean && /[a-z]{3}/i.test(clean)) {
        ingredients.push(clean)
        costs.push({ ing: clean, price, share: 1 })
        changes.push(`added ${clean} to the ingredients`)
        continue
      }
    }
    if ((CAL.test(t) || PRO.test(t)) && t.length < 90) {
      noteMacros = { calories: num(CAL, t), protein: num(PRO, t), carbs: num(CARB, t), fat: num(FAT, t) }
      changes.push('moved the macros from your notes')
      continue
    }
    keep.push(t)
  }

  const per = servings && servings > 0 ? servings : 1
  const fromLines = gotMacros
    ? {
        calories: Math.round(totals.calories / per), protein: Math.round(totals.protein / per),
        carbs: totals.carbs ? Math.round(totals.carbs / per) : input.carbs, fat: totals.fat ? Math.round(totals.fat / per) : input.fat,
      }
    : {}
  if (gotMacros && per > 1) changes.push(`split the totals across ${per} servings`)

  return {
    ...input,
    ingredients,
    servings,
    calories: noteMacros?.calories ?? fromLines.calories ?? input.calories,
    protein: noteMacros?.protein ?? fromLines.protein ?? input.protein,
    carbs: noteMacros?.carbs ?? fromLines.carbs ?? input.carbs,
    fat: noteMacros?.fat ?? fromLines.fat ?? input.fat,
    notes: keep.join('\n') || undefined,
    costs,
    changes,
    usedAI: false,
  }
}

// ---------- Claude ----------

const Out = z.object({
  title: z.string(),
  summary: z.string(),
  ingredients: z.array(z.object({
    line: z.string(),
    price: z.number(),
    package: z.string(),
    share: z.number(),
    have: z.boolean(),
    price_estimated: z.boolean(),
  })),
  steps: z.array(z.string()),
  servings: z.number(),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  tags: z.array(z.string()),
  notes: z.string(),
  changes: z.array(z.string()),
})

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: Object.keys(Out.shape),
  properties: {
    title: { type: 'string', description: 'Dish name. Keep the user’s title unless it is clearly a placeholder or a pasted caption.' },
    summary: { type: 'string', description: 'One sentence describing the dish (rewrite it if the old one is wrong now). Empty string if nothing to say.' },
    ingredients: {
      type: 'array',
      description: 'Clean ingredient list, one item each. Remove prices and nutrition from the text; they go in the other fields.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['line', 'price', 'package', 'share', 'have', 'price_estimated'],
        properties: {
          line: { type: 'string', description: 'Amount first, then the ingredient, e.g. "8 oz ground beef". No prices or calories.' },
          price: { type: 'number', description: 'Store price of the package the user buys, in US dollars. 0 if unknown and not estimating.' },
          package: { type: 'string', description: 'Package being priced, e.g. "1 lb pack", "32 oz carton". Empty if unknown.' },
          share: { type: 'number', description: 'Fraction of that package one batch of this recipe uses, from 0.01 to 1. If the user priced exactly the amount they use, 1.' },
          have: { type: 'boolean', description: 'True only if the user said they already have it.' },
          price_estimated: { type: 'boolean', description: 'True if you guessed the price; false if the user gave it.' },
        },
      },
    },
    steps: { type: 'array', items: { type: 'string' }, description: 'Method steps in order. Keep the user’s steps; add steps only if the user wrote them somewhere else (e.g. in notes).' },
    servings: { type: 'number', description: 'Servings one batch makes. Use what the user wrote anywhere; otherwise keep the existing value.' },
    calories: { type: 'number', description: 'Calories PER SERVING. If the user listed calories per ingredient, add them up for the batch and divide by servings.' },
    protein: { type: 'number', description: 'Protein grams per serving (same rule).' },
    carbs: { type: 'number', description: 'Carb grams per serving; estimate from the ingredients if not given.' },
    fat: { type: 'number', description: 'Fat grams per serving; estimate from the ingredients if not given.' },
    tags: { type: 'array', items: { type: 'string' }, description: '2 to 6 short lowercase tags. Keep the existing ones that still fit.' },
    notes: { type: 'string', description: 'Only what is left over that did not fit any field (tips, reminders, opinions), in the user’s words. Empty string if everything was filed.' },
    changes: { type: 'array', items: { type: 'string' }, description: 'Short lowercase phrases saying what you moved or filled in, e.g. "moved prices to costs", "set servings to 2", "estimated prices for 3 ingredients".' },
  },
}

const SYSTEM = `You tidy up a recipe card in a personal food app. The user types information wherever is easiest: prices and calories inside ingredient lines, servings or macros in the notes, steps in the summary, and so on. Your job is to file every piece of information in the field where it belongs and remove it from where it was typed.
Rules:
- Never lose information. Anything that doesn't fit a field stays in notes, in the user's words.
- Never invent ingredients or steps.
- Ingredient lines: amount first, then the ingredient. Prices go in price/package/share, nutrition goes into the per-serving totals.
- When the user priced an ingredient, use their price and set price_estimated false.
- A price next to an ingredient is normally what the whole store package cost, not the amount in the recipe. If the user says how big the package is (e.g. "potatoes were 1 lb 12 oz"), set package to that and share = amount one batch uses / package size, converting units (16 oz = 1 lb). Only use share 1 when the recipe uses the whole package or the user says the price is for exactly that amount. If the package size is unknown, keep share 1 and say in changes that the package size is needed.
- Amounts in ingredient lines are for the whole batch unless the user says they are per serving (e.g. "the oz are per bowl"). If they are per serving, rewrite each line for the whole batch (amount × servings, e.g. "18 oz frozen potatoes (9 oz per bowl)") and compute shares from the batch amount.
- Calories and macros are per serving. When the user gives them per ingredient for the batch, total them and divide by servings; when the ingredient amounts and their calories are per serving, just add them up (don't divide).
- Keep numbers the user typed exactly; round your own estimates to whole numbers (prices to cents).`

const priceRule = (estimate: boolean) => estimate
  ? 'For ingredients with no price, ESTIMATE a typical US grocery price (store brand at a store like Walmart or Kroger) for the package size people normally buy, set price_estimated true, and set share to the recipe amount divided by the package size (pantry items like oil or spices are usually a small share).'
  : 'Do not estimate prices: leave price 0, package empty and share 1 for ingredients the user didn’t price, unless the existing cost data already has them.'

export function haveCredentials(): boolean {
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)
}

async function aiTidy(input: TidyInput): Promise<TidyResult> {
  const client = new Anthropic()
  const card = {
    title: input.title, summary: input.summary ?? '', ingredients: input.ingredients, steps: input.steps,
    servings: input.servings ?? null, calories: input.calories ?? null, protein: input.protein ?? null,
    carbs: input.carbs ?? null, fat: input.fat ?? null, tags: input.tags, notes: input.notes ?? '',
    existing_costs: input.costs ?? [],
  }
  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Here is the recipe card as the user left it:\n${JSON.stringify(card, null, 2)}\n\n${priceRule(!!input.estimatePrices)}\n\nReturn the tidied card.`,
    }],
  })
  const usage = usageOf(response.usage, input.estimatePrices ? 'tidy + prices' : 'tidy')
  if (response.stop_reason === 'refusal') throw new TidyError('The AI declined to tidy this one.')
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const parsed = Out.safeParse(JSON.parse(text))
  if (!parsed.success) throw new TidyError('The AI returned something unexpected. Try again.')
  const o = parsed.data
  const pos = (n: number) => (n > 0 ? n : undefined)
  return {
    title: o.title || input.title,
    summary: o.summary || undefined,
    ingredients: o.ingredients.map((i) => i.line),
    steps: o.steps,
    servings: pos(o.servings) ?? input.servings,
    calories: pos(o.calories) ?? input.calories,
    protein: pos(o.protein) ?? input.protein,
    carbs: pos(o.carbs) ?? input.carbs,
    fat: pos(o.fat) ?? input.fat,
    tags: o.tags.map((t) => t.toLowerCase()),
    notes: o.notes.trim() || undefined,
    costs: o.ingredients
      .filter((i) => i.price > 0)
      .map((i) => ({
        ing: i.line, price: Math.round(i.price * 100) / 100, pkg: i.package || undefined,
        share: Math.min(1, Math.max(0.01, i.share || 1)), have: i.have || undefined, estimated: i.price_estimated || undefined,
      })),
    changes: o.changes,
    usedAI: true,
    usage,
  }
}

export async function tidyRecipe(input: TidyInput): Promise<TidyResult> {
  if (!input || !Array.isArray(input.ingredients)) throw new TidyError('Nothing to tidy.')
  if (haveCredentials()) return aiTidy(input)
  if (input.estimatePrices) throw new TidyError('Estimating prices needs the Claude API key. You can type prices in by hand.')
  return ruleTidy(input)
}

export async function handleTidyRequest(body: unknown, passcode?: string | null): Promise<{ status: number; json: unknown }> {
  const required = passcodeRequired()
  if (required && passcode !== required) {
    return { status: 401, json: { error: 'This app’s AI tools are locked. Enter the passcode in Settings.' } }
  }
  try {
    return { status: 200, json: await tidyRecipe(body as TidyInput) }
  } catch (e) {
    if (e instanceof TidyError) return { status: 400, json: { error: e.message } }
    if (e instanceof Anthropic.AuthenticationError) return { status: 500, json: { error: 'The Claude API key on the server is invalid.' } }
    if (e instanceof Anthropic.RateLimitError) return { status: 429, json: { error: 'Too many requests at once. Try again in a minute.' } }
    if (e instanceof Anthropic.APIError) return { status: 502, json: { error: `The AI service had a problem (${e.status}). Try again.` } }
    console.error('tidy failed', e)
    return { status: 500, json: { error: 'Something went wrong tidying that recipe.' } }
  }
}
