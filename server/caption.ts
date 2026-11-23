/**
 * Rule-based recipe reader for social media captions. Used when no Claude API key
 * is set (and to clean the caption before it goes to Claude). Handles the common
 * creator format:
 *
 *   FULL RECIPE BELOW
 *   Macros: 361 Cals, 49g Protein ...
 *   Ingredients
 *   - 350ml milk
 *   1. Mix ...
 *   #hashtags
 */

export interface ParsedCaption {
  title?: string
  summary?: string
  ingredients: string[]
  steps: string[]
  servings?: number
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  tags: string[]
}

/** Instagram page titles look like: Name on Instagram: "caption" */
export function splitInstagramTitle(title?: string): { author?: string; caption?: string } {
  const m = title?.match(/^(.*?) on Instagram:\s*["“]([\s\S]*?)["”]?\s*$/)
  return m ? { author: m[1].trim(), caption: m[2].trim() } : {}
}

/** Strips the "33K likes, 155 comments - handle on May 9, 2026: "…" wrapper from descriptions. */
export function stripSocialPrefix(desc?: string): string | undefined {
  if (!desc) return desc
  const m = desc.match(/^[\d.,]+[KMB]?\s+likes?,\s*[\d.,]+[KMB]?\s+comments?\s*-\s*[^:]+?:\s*["“]([\s\S]*?)["”]?\s*$/i)
  return (m ? m[1] : desc).trim()
}

const BULLET = /^\s*(?:[-–—•*·▪►✔✅☑️🔸🔹👉➡️]|\p{Extended_Pictographic})+\s*/u
const NUMBERED = /^\s*(?:step\s*)?(\d{1,2})\s*[.)\-:]\s+/i
const QTY_START = /^\s*(?:\d+[\d./½¼¾⅓⅔]*|½|¼|¾|⅓|⅔|a|an|one|two|half|pinch|dash|tsp|tbsp|cup|scoop)\b/i
const UNIT = /\b(?:g|kg|ml|l|oz|lb|lbs|cups?|tbsp|tsp|tablespoons?|teaspoons?|scoops?|slices?|cloves?|pinch|dash|grams?)\b/i

const ING_HEADER = /^\s*(?:\p{Extended_Pictographic}\s*)*ingredients?\s*:?\s*$/iu
const STEP_HEADER = /^\s*(?:\p{Extended_Pictographic}\s*)*(?:method|directions|instructions|steps|how to(?: make)?(?: it)?|recipe steps)\s*:?\s*$/iu
const MACRO_HEADER = /^\s*(?:\p{Extended_Pictographic}\s*)*(?:macros?|nutrition|per serving)\b.*$/iu
const NOISE = /(full recipe|recipe below|recipe in (?:the )?comments|save (?:this|for later)|follow (?:me|for)|link in bio|comment ["“]?\w+["”]? (?:below|for))/i
const GENERIC_TAGS = new Set(['fyp', 'foryou', 'foryoupage', 'viral', 'explore', 'explorepage', 'reels', 'reel', 'trending', 'instagood', 'food', 'foodie', 'recipe', 'recipes'])

function num(re: RegExp, text: string): number | undefined {
  const m = text.match(re)
  return m ? parseFloat(m[1]) : undefined
}

/** Removes discount-code promos like (Code: "JADEN" for 20% off). */
function cleanLine(line: string): string {
  let s = line.replace(BULLET, '').replace(NUMBERED, '')
  s = s.replace(/\s*\(?\s*(?:use\s+)?code[:\s]+["“”']?[\w-]+["“”']?[^)]*\)?/gi, '')
  s = s.replace(/\s+/g, ' ').trim()
  const open = (s.match(/\(/g) || []).length
  const close = (s.match(/\)/g) || []).length
  if (open > close) s += ')'.repeat(open - close)
  return s.replace(/\s+([,.)])/g, '$1').trim()
}

const DISHES: [RegExp, string][] = [
  [/ninja creami|\bcreami\b/i, 'Ninja Creami'],
  [/ice ?cream/i, 'Ice Cream'],
  [/cheesecake/i, 'Cheesecake'],
  [/brownies?/i, 'Brownies'],
  [/cookies?\b/i, 'Cookies'],
  [/pancakes?/i, 'Pancakes'],
  [/waffles?/i, 'Waffles'],
  [/overnight oats|\boats\b|oatmeal/i, 'Oats'],
  [/muffins?/i, 'Muffins'],
  [/smoothie/i, 'Smoothie'],
  [/(?:protein )?shake/i, 'Shake'],
  [/burrito/i, 'Burrito'],
  [/tacos?/i, 'Tacos'],
  [/wraps?\b/i, 'Wrap'],
  [/pizza/i, 'Pizza'],
  [/pasta|penne|spaghetti|noodles/i, 'Pasta'],
  [/(?:rice )?bowl/i, 'Bowl'],
  [/salad/i, 'Salad'],
  [/sandwich/i, 'Sandwich'],
  [/chicken/i, 'Chicken'],
]
const FLAVORS = [
  'cookies & cream', 'cookies and cream', 'peanut butter', 'chocolate', 'coffee', 'vanilla', 'strawberry', 'banana',
  'blueberry', 'cinnamon', 'pumpkin', 'mint', 'caramel', 'biscoff', 'lemon', 'mango', 'matcha', 'oreo', 'cajun', 'garlic', 'buffalo', 'teriyaki',
]
const title = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

function guessTitle(text: string, protein?: number, calories?: number): string | undefined {
  const lower = text.toLowerCase()
  const dishes: string[] = []
  for (const [re, name] of DISHES) {
    if (re.test(text) && !dishes.includes(name)) dishes.push(name)
    if (dishes.length === 2) break
  }
  // "Ninja Creami" already implies ice cream.
  const dish = dishes[0] === 'Ninja Creami' ? 'Ninja Creami' : dishes[0]
  if (!dish) return undefined
  const flavors = FLAVORS.filter((f) => lower.includes(f))
    .sort((a, b) => lower.indexOf(a) - lower.indexOf(b))
    .slice(0, 2)
    .map((f) => title(f.replace(' and ', ' & ')))
  const highProtein = protein && calories ? protein / calories >= 0.08 : (protein ?? 0) >= 25
  return [...flavors, highProtein && !/protein/i.test(dish) ? 'Protein' : '', dish].filter(Boolean).join(' ')
}

export function parseCaption(raw?: string): ParsedCaption {
  const out: ParsedCaption = { ingredients: [], steps: [], tags: [] }
  if (!raw) return out
  const text = raw.replace(/\r/g, '')

  out.tags = [...new Set((text.match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.slice(1).toLowerCase()))]
    .filter((t) => !GENERIC_TAGS.has(t))
    .slice(0, 6)

  // Macros can be written "361 Cals" / "Calories: 361" / "49g Protein" / "Protein: 49g"
  out.calories = num(/(\d{2,4})\s*(?:k?cals?|kcal|calories)\b/i, text) ?? num(/(?:calories|cals?|kcal)\s*[:\-]?\s*(\d{2,4})/i, text)
  out.protein = num(/(\d{1,3}(?:\.\d)?)\s*g\s*(?:of\s*)?protein/i, text) ?? num(/protein\s*[:\-]?\s*(\d{1,3}(?:\.\d)?)\s*g?/i, text)
  out.carbs = num(/(\d{1,3}(?:\.\d)?)\s*g\s*(?:of\s*)?carb/i, text) ?? num(/carbs?(?:ohydrates)?\s*[:\-]?\s*(\d{1,3}(?:\.\d)?)\s*g?/i, text)
  out.fat = num(/(\d{1,3}(?:\.\d)?)\s*g\s*(?:of\s*)?fats?\b/i, text) ?? num(/fats?\s*[:\-]?\s*(\d{1,3}(?:\.\d)?)\s*g?/i, text)
  out.servings = num(/(?:serves|servings?|makes)\s*[:\-]?\s*(\d{1,2})/i, text)
  if (!out.servings && (out.calories || out.protein)) out.servings = 1

  type Mode = 'none' | 'macros' | 'ing' | 'steps'
  let mode: Mode = 'none'
  const intro: string[] = []

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line) {
      if (mode === 'macros') mode = 'none'
      continue
    }
    if (/^#/.test(line) && !line.replace(/#[\p{L}\p{N}_]+/gu, '').trim()) continue // hashtag-only line
    if (ING_HEADER.test(line)) { mode = 'ing'; continue }
    if (STEP_HEADER.test(line)) { mode = 'steps'; continue }
    if (MACRO_HEADER.test(line)) { mode = 'macros'; continue }
    if (mode === 'macros' && /\d/.test(line) && /(cal|protein|carb|fat|fibre|fiber|sugar)/i.test(line)) continue

    const numbered = NUMBERED.test(line)
    const bulleted = BULLET.test(line)
    const looksLikeIngredient = (bulleted || QTY_START.test(line)) && (UNIT.test(line) || QTY_START.test(line.replace(BULLET, '')))

    if (numbered && mode !== 'ing') {
      out.steps.push(cleanLine(line))
      mode = 'steps'
    } else if (mode === 'ing' && (numbered || bulleted || looksLikeIngredient || line.length < 80)) {
      // A numbered line right after the ingredients usually starts the method.
      if (numbered && out.ingredients.length && /^\s*1\s*[.)]/.test(line)) {
        out.steps.push(cleanLine(line))
        mode = 'steps'
      } else {
        out.ingredients.push(cleanLine(line))
      }
    } else if (mode === 'steps' && !NOISE.test(line)) {
      // Continuation text inside the method.
      const prev = out.steps[out.steps.length - 1]
      if (prev && !numbered && !bulleted && !/[.!?)]$/.test(prev)) out.steps[out.steps.length - 1] += ' ' + cleanLine(line)
      else out.steps.push(cleanLine(line))
    } else if (mode === 'none' && looksLikeIngredient && bulleted) {
      out.ingredients.push(cleanLine(line))
    } else if (mode === 'none' && !NOISE.test(line) && !MACRO_HEADER.test(line)) {
      intro.push(cleanLine(line))
    }
  }

  out.ingredients = out.ingredients.map((s) => s.replace(/#[\p{L}\p{N}_]+/gu, '').trim()).filter(Boolean)
  out.steps = out.steps.map((s) => s.replace(/#[\p{L}\p{N}_]+/gu, '').trim()).filter(Boolean)

  const firstIntro = intro
    .map((l) => l.replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim())
    .find((l) => l.length > 3 && l.length < 70 && !/^[@#]/.test(l) && !/^(serves|makes|servings)/i.test(l))
  // The creator's own first line is the best title when it names a dish.
  const introNamesDish = firstIntro && DISHES.some(([re]) => re.test(firstIntro))
  out.title = introNamesDish ? title(firstIntro!) : guessTitle(text, out.protein, out.calories) ?? firstIntro
  out.summary = intro.join(' ').slice(0, 300) || undefined

  if (out.tags.length < 6) {
    const extra: string[] = []
    if (/creami/i.test(text)) extra.push('ninja creami')
    if (out.protein && out.calories && out.protein / out.calories >= 0.1) extra.push('high protein')
    if (/ice ?cream|cheesecake|brownie|dessert|creami/i.test(text)) extra.push('dessert')
    out.tags = [...new Set([...extra, ...out.tags])].slice(0, 6)
  }
  return out
}
