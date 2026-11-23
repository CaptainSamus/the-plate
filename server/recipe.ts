/**
 * Recipe importer: turns a link (Instagram, TikTok, YouTube, recipe blogs), pasted
 * text, and/or a screenshot into a structured recipe.
 *
 * Runs on the server (Vite dev middleware locally, a Vercel function in production)
 * because browsers can't read other sites' pages directly, and so the Claude API key
 * never reaches the browser.
 *
 * It only uses public, documented routes: TikTok and YouTube oEmbed, and the
 * metadata a page serves to an ordinary visitor. It does not log in anywhere or
 * pretend to be another crawler, so some Instagram posts will return little; the
 * paste-text and screenshot inputs cover those.
 */
import { passcodeRequired } from './gate.js'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { parseCaption, splitInstagramTitle, stripSocialPrefix } from './caption.js'
import { usageOf } from './usage.js'
import type { AIUsage } from './usage.js'

export interface ImportInput {
  url?: string
  text?: string
  /** data:image/...;base64,... (already shrunk by the browser) */
  image?: string
}

export interface ImportResult {
  title: string
  url?: string
  source?: string
  author?: string
  image?: string // data URL of the thumbnail, if one was found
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
  /** Human-readable note on what was and wasn't found. */
  message: string
  usedAI: boolean
  /** Tokens and dollars, when the AI was used. */
  usage?: AIUsage
}

const UA = 'ThePlate/1.0 (personal recipe saver)'
const MAX_PAGE_BYTES = 3_000_000
const MAX_IMAGE_BYTES = 4_000_000

// ---------- fetching ----------

function assertPublicUrl(raw: string): URL {
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    throw new ImportError('That doesn’t look like a link.')
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new ImportError('Only http(s) links are supported.')
  const h = u.hostname.toLowerCase()
  if (
    h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === '[::1]'
  ) {
    throw new ImportError('That link points to a private address.')
  }
  return u
}

/** Set when a site refused the request (e.g. 403), so the message can say so. */
let lastBlocked = false

async function fetchText(url: string): Promise<string | null> {
  lastBlocked = false
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8' },
      redirect: 'follow',
      signal: AbortSignal.timeout(12_000),
    })
    if (!res.ok) {
      lastBlocked = res.status === 401 || res.status === 403 || res.status === 429
      return null
    }
    const buf = await res.arrayBuffer()
    return new TextDecoder().decode(buf.byteLength > MAX_PAGE_BYTES ? buf.slice(0, MAX_PAGE_BYTES) : buf)
  } catch {
    return null
  }
}

async function fetchJson<T>(url: string): Promise<T | null> {
  const t = await fetchText(url)
  if (!t) return null
  try {
    return JSON.parse(t) as T
  } catch {
    return null
  }
}

async function fetchImageAsDataUrl(url: string): Promise<{ dataUrl: string; mediaType: string; base64: string } | null> {
  try {
    assertPublicUrl(url)
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12_000) })
    if (!res.ok) return null
    const type = (res.headers.get('content-type') || '').split(';')[0].trim()
    if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.byteLength > MAX_IMAGE_BYTES) return null
    const base64 = buf.toString('base64')
    return { dataUrl: `data:${type};base64,${base64}`, mediaType: type, base64 }
  } catch {
    return null
  }
}

// ---------- page parsing ----------

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

function meta(html: string, key: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, 'i')
  const tag = html.match(re)?.[0]
  const content = tag?.match(/content=["']([^"']*)["']/i)?.[1]
  return content ? decodeEntities(content).trim() : undefined
}

interface PageInfo {
  title?: string
  description?: string
  image?: string
  siteName?: string
  author?: string
  recipe?: {
    name?: string
    ingredients: string[]
    steps: string[]
    servings?: number
    calories?: number
    protein?: number
    carbs?: number
    fat?: number
    image?: string
  }
}

type Json = unknown

function findRecipeNode(node: Json): Record<string, Json> | null {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findRecipeNode(n)
      if (r) return r
    }
    return null
  }
  const obj = node as Record<string, Json>
  const t = obj['@type']
  if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return obj
  for (const k of ['@graph', 'mainEntity', 'itemListElement']) {
    const r = findRecipeNode(obj[k])
    if (r) return r
  }
  return null
}

function flattenSteps(x: Json): string[] {
  if (!x) return []
  if (typeof x === 'string') return x.split(/\n+/).map((s) => decodeEntities(s).trim()).filter(Boolean)
  if (Array.isArray(x)) return x.flatMap(flattenSteps)
  if (typeof x === 'object') {
    const o = x as Record<string, Json>
    if (o.itemListElement) return flattenSteps(o.itemListElement)
    if (typeof o.text === 'string') return [decodeEntities(o.text).trim()]
    if (typeof o.name === 'string') return [decodeEntities(o.name).trim()]
  }
  return []
}

const firstNumber = (x: Json): number | undefined => {
  const s = Array.isArray(x) ? x[0] : x
  const m = String(s ?? '').match(/[\d.]+/)
  return m ? parseFloat(m[0]) : undefined
}

function imageUrl(x: Json): string | undefined {
  if (!x) return undefined
  if (typeof x === 'string') return x
  if (Array.isArray(x)) return imageUrl(x[0])
  if (typeof x === 'object') return imageUrl((x as Record<string, Json>).url)
  return undefined
}

function parsePage(html: string): PageInfo {
  const info: PageInfo = {
    title: meta(html, 'og:title') || decodeEntities(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '').trim() || undefined,
    description: meta(html, 'og:description') || meta(html, 'description') || meta(html, 'twitter:description'),
    image: meta(html, 'og:image') || meta(html, 'twitter:image'),
    siteName: meta(html, 'og:site_name'),
    author: meta(html, 'author'),
  }
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const node = findRecipeNode(JSON.parse(m[1].trim()))
      if (!node) continue
      const n = (node.nutrition ?? {}) as Record<string, Json>
      info.recipe = {
        name: typeof node.name === 'string' ? decodeEntities(node.name) : undefined,
        ingredients: Array.isArray(node.recipeIngredient) ? node.recipeIngredient.map((s) => decodeEntities(String(s)).trim()) : [],
        steps: flattenSteps(node.recipeInstructions),
        servings: firstNumber(node.recipeYield),
        calories: firstNumber(n.calories),
        protein: firstNumber(n.proteinContent),
        carbs: firstNumber(n.carbohydrateContent),
        fat: firstNumber(n.fatContent),
        image: imageUrl(node.image),
      }
      break
    } catch {
      /* ignore malformed JSON-LD */
    }
  }
  return info
}

// ---------- per-platform gathering ----------

interface Gathered {
  blocked?: boolean
  title?: string
  caption?: string
  author?: string
  source?: string
  imageUrl?: string
  recipe?: PageInfo['recipe']
}

function sourceName(u: URL): string {
  const h = u.hostname.replace(/^www\.|^m\./, '')
  if (h.includes('instagram.com')) return 'Instagram'
  if (h.includes('tiktok.com')) return 'TikTok'
  if (h.includes('youtube.com') || h === 'youtu.be') return 'YouTube'
  if (h.includes('pinterest.')) return 'Pinterest'
  if (h.includes('facebook.com')) return 'Facebook'
  return h
}

async function gather(u: URL): Promise<Gathered> {
  const source = sourceName(u)
  const href = u.toString()

  if (source === 'TikTok') {
    const o = await fetchJson<{ title?: string; author_name?: string; thumbnail_url?: string }>(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(href)}`,
    )
    if (o) return { source, caption: o.title, author: o.author_name, imageUrl: o.thumbnail_url }
  }

  if (source === 'YouTube') {
    const o = await fetchJson<{ title?: string; author_name?: string; thumbnail_url?: string }>(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(href)}`,
    )
    const page = await fetchText(href)
    const desc = page?.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1]
    let caption: string | undefined
    if (desc) {
      try {
        caption = JSON.parse(`"${desc}"`)
      } catch {
        caption = desc
      }
    }
    if (o || caption) return { source, title: o?.title, caption: caption ?? o?.title, author: o?.author_name, imageUrl: o?.thumbnail_url }
  }

  const html = await fetchText(href)
  if (!html) return { source, blocked: lastBlocked }
  const p = parsePage(html)

  // Instagram puts the full caption in the page title ("Name on Instagram: "…"")
  // and a shortened copy in the description, wrapped in like/comment counts.
  const ig = source === 'Instagram' ? splitInstagramTitle(p.title) : {}
  const desc = stripSocialPrefix(p.description)
  const titleIsCaption = !ig.caption && !!p.title && p.title.length > 120 && p.title.length > (desc?.length ?? 0)
  const caption = ig.caption ?? (titleIsCaption ? p.title : desc)

  return {
    source: p.siteName && !['Instagram', 'TikTok', 'YouTube'].includes(source) ? p.siteName : source,
    title: p.recipe?.name || (ig.caption || titleIsCaption ? undefined : p.title),
    caption,
    author: ig.author || p.author,
    imageUrl: p.recipe?.image || p.image,
    recipe: p.recipe,
  }
}

// ---------- Claude ----------

const RecipeSchema = z.object({
  found_recipe: z.boolean(),
  title: z.string(),
  summary: z.string(),
  ingredients: z.array(z.string()),
  steps: z.array(z.string()),
  servings: z.number(),
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  tags: z.array(z.string()),
  missing_note: z.string(),
})

const RECIPE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: Object.keys(RecipeSchema.shape),
  properties: {
    found_recipe: { type: 'boolean', description: 'True only if the source actually contains enough to make the dish (ingredients at minimum).' },
    title: { type: 'string', description: 'Short, appetizing dish name, e.g. "Protein Cookies & Cream Ninja Creami".' },
    summary: { type: 'string', description: 'One sentence describing the dish.' },
    ingredients: { type: 'array', items: { type: 'string' }, description: 'One ingredient per item with amounts, as written in the source. Empty if none were given.' },
    steps: { type: 'array', items: { type: 'string' }, description: 'Short imperative steps in order. Empty if none were given.' },
    servings: { type: 'number', description: 'Servings the recipe makes; your best estimate if not stated (use 1 for single-portion recipes).' },
    calories: { type: 'number', description: 'Estimated calories per serving, from the source if stated, otherwise estimated from the ingredients. 0 if there is no way to tell.' },
    protein: { type: 'number', description: 'Grams of protein per serving (stated or estimated).' },
    carbs: { type: 'number', description: 'Grams of carbs per serving (stated or estimated).' },
    fat: { type: 'number', description: 'Grams of fat per serving (stated or estimated).' },
    tags: { type: 'array', items: { type: 'string' }, description: '2 to 5 short lowercase tags, e.g. "ninja creami", "high protein", "dessert", "meal prep".' },
    missing_note: { type: 'string', description: 'If something is missing (e.g. the caption says "recipe in comments"), a short note telling the user what to paste or screenshot. Empty string otherwise.' },
  },
}

const SYSTEM = `You turn social media food posts, recipe pages, pasted text and screenshots into clean recipes for a personal food app.
Rules:
- Use only what the sources say for ingredients and steps. Never invent a recipe that isn't there; if the source only shows the dish, set found_recipe to false and leave ingredients and steps empty.
- Clean up social-media noise (hashtags, "follow for more", emojis) and keep amounts exactly as written.
- Nutrition: if the source states macros, use them. Otherwise estimate per serving from the ingredients and amounts using typical values. Round to whole numbers.
- Screenshots may show a recipe card, a comment with the recipe, or text overlaid on a video frame; read them carefully.`

function haveCredentials(): boolean {
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)
}

async function askClaude(sources: {
  url?: string
  source?: string
  title?: string
  caption?: string
  author?: string
  pageRecipe?: PageInfo['recipe']
  pastedText?: string
  thumbnail?: { mediaType: string; base64: string }
  screenshot?: { mediaType: string; base64: string }
}) {
  const client = new Anthropic()
  const parts: string[] = []
  if (sources.url) parts.push(`Link: ${sources.url} (${sources.source ?? 'web'})`)
  if (sources.author) parts.push(`Posted by: ${sources.author}`)
  if (sources.title) parts.push(`Page title: ${sources.title}`)
  if (sources.caption) parts.push(`Caption / description:\n${sources.caption}`)
  if (sources.pageRecipe) parts.push(`Structured recipe data found on the page:\n${JSON.stringify(sources.pageRecipe)}`)
  if (sources.pastedText) parts.push(`Text the user pasted (may be a caption or a comment containing the recipe):\n${sources.pastedText}`)
  if (!parts.length) parts.push('No text was available. Work from the image(s) only.')

  type Img = { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'; data: string } }
  const img = (i: { mediaType: string; base64: string }): Img => ({
    type: 'image',
    source: { type: 'base64', media_type: i.mediaType as Img['source']['media_type'], data: i.base64 },
  })
  const content: Array<Img | { type: 'text'; text: string }> = []
  if (sources.screenshot) content.push(img(sources.screenshot), { type: 'text', text: 'Above: a screenshot the user took of the recipe.' })
  if (sources.thumbnail) content.push(img(sources.thumbnail), { type: 'text', text: 'Above: the post’s thumbnail image.' })
  content.push({ type: 'text', text: parts.join('\n\n') + '\n\nExtract the recipe.' })

  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    // Refusals are unlikely for recipes; if one happens, the API retries on a fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: RECIPE_JSON_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  })

  const usage = usageOf(response.usage, 'import')
  if (response.stop_reason === 'refusal') throw new ImportError('The AI declined to read this one. You can still fill it in by hand.')
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const parsed = RecipeSchema.safeParse(JSON.parse(text))
  if (!parsed.success) throw new ImportError('The AI returned something unexpected. Try again.')
  return { ...parsed.data, usage }
}

// ---------- main ----------

export class ImportError extends Error {}

function splitDataUrl(d?: string): { mediaType: string; base64: string } | undefined {
  const m = d?.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/)
  return m ? { mediaType: m[1], base64: m[2] } : undefined
}

export async function importRecipe(input: ImportInput): Promise<ImportResult> {
  const url = input.url?.trim() ? assertPublicUrl(input.url) : undefined
  const pastedText = input.text?.trim().slice(0, 20_000) || undefined
  const screenshot = splitDataUrl(input.image)
  if (!url && !pastedText && !screenshot) throw new ImportError('Paste a link, some recipe text, or add a screenshot.')

  const g: Gathered = url ? await gather(url) : {}
  const thumb = g.imageUrl ? await fetchImageAsDataUrl(new URL(g.imageUrl, url).toString()) : null

  // Rule-based read of the caption / pasted text. Used directly when there's no API key,
  // and as a fallback for anything the page's structured data didn't provide.
  const pc = !g.recipe?.ingredients.length ? parseCaption([pastedText, g.caption].filter(Boolean).join('\n\n')) : null

  const base: ImportResult = {
    title: g.recipe?.name || pc?.title || g.title || 'Untitled recipe',
    url: url?.toString(),
    source: g.source,
    author: g.author,
    image: thumb?.dataUrl ?? input.image,
    summary: pc ? pc.summary : undefined,
    ingredients: g.recipe?.ingredients.length ? g.recipe.ingredients : pc?.ingredients ?? [],
    steps: g.recipe?.steps.length ? g.recipe.steps : pc?.steps ?? [],
    servings: g.recipe?.servings ?? pc?.servings,
    calories: g.recipe?.calories ?? pc?.calories,
    protein: g.recipe?.protein ?? pc?.protein,
    carbs: g.recipe?.carbs ?? pc?.carbs,
    fat: g.recipe?.fat ?? pc?.fat,
    tags: pc?.tags ?? [],
    incomplete: !(g.recipe?.ingredients.length || pc?.ingredients.length),
    message: '',
    usedAI: false,
  }

  const gotText = !!(g.caption || g.recipe || pastedText)

  const blockedMsg = `${g.source ?? 'That site'} doesn’t let apps read its pages. Copy the recipe text and paste it, or add a screenshot.`

  if (!haveCredentials()) {
    base.message = g.blocked && !pastedText
      ? blockedMsg
      : !base.incomplete
        ? base.calories ? 'Recipe read from the post.' : 'Recipe read from the post. It didn’t list macros, so fill those in (or add a Claude API key to estimate them).'
        : gotText
          ? 'The post didn’t include the ingredients. If they’re in a comment or the video, paste the text or add a screenshot.'
          : 'This link didn’t share any text. Paste the caption or add a screenshot.'
    return base
  }

  if (!gotText && !screenshot && !thumb) {
    base.message = g.blocked ? blockedMsg : url && g.source === 'Instagram'
      ? 'Instagram didn’t share this post’s caption. Copy the caption (or the comment with the recipe) and paste it, or add a screenshot.'
      : 'Couldn’t read anything from that link. Paste the recipe text or add a screenshot.'
    return base
  }

  const ai = await askClaude({
    url: url?.toString(), source: g.source, title: g.title, caption: g.caption, author: g.author,
    pageRecipe: g.recipe, pastedText, thumbnail: thumb ?? undefined, screenshot,
  })

  return {
    ...base,
    title: ai.title || base.title,
    summary: ai.summary || base.summary,
    ingredients: ai.ingredients.length ? ai.ingredients : base.ingredients,
    steps: ai.steps.length ? ai.steps : base.steps,
    servings: ai.servings || base.servings,
    calories: ai.calories || base.calories,
    protein: ai.protein || base.protein,
    carbs: ai.carbs || base.carbs,
    fat: ai.fat || base.fat,
    tags: ai.tags.map((t) => t.toLowerCase()),
    incomplete: !ai.found_recipe,
    message: ai.found_recipe
      ? 'Recipe filled in. Nutrition is an estimate unless the post listed it.'
      : ai.missing_note || 'The post didn’t include the recipe itself. Paste the caption or comment, or add a screenshot.',
    usedAI: true,
    usage: ai.usage,
  }
}

/** Shared request handler for both the dev server and the Vercel function. */
export async function handleImportRequest(body: unknown, passcode?: string | null): Promise<{ status: number; json: unknown }> {
  const required = passcodeRequired()
  if (required && passcode !== required) {
    return { status: 401, json: { error: 'This app’s recipe import is locked. Enter the passcode in Settings.' } }
  }
  try {
    const b = (body ?? {}) as ImportInput
    return { status: 200, json: await importRecipe({ url: b.url, text: b.text, image: b.image }) }
  } catch (e) {
    if (e instanceof ImportError) return { status: 400, json: { error: e.message } }
    if (e instanceof Anthropic.AuthenticationError) return { status: 500, json: { error: 'The Claude API key on the server is invalid.' } }
    if (e instanceof Anthropic.RateLimitError) return { status: 429, json: { error: 'Too many imports at once. Try again in a minute.' } }
    if (e instanceof Anthropic.APIError) return { status: 502, json: { error: `The AI service had a problem (${e.status}). Try again.` } }
    console.error('import failed', e)
    return { status: 500, json: { error: 'Something went wrong reading that recipe.' } }
  }
}
