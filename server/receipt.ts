/**
 * Reads grocery receipts (photos, or text copied from an online order / e-receipt)
 * into a list of items with prices, for the user's personal price book.
 */
import { passcodeRequired } from './gate.js'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { haveCredentials } from './tidy.js'
import { usageOf } from './usage.js'
import type { AIUsage } from './usage.js'

export class ReceiptError extends Error {}

export interface ReceiptItem {
  name: string
  receiptText?: string
  size?: string
  /** What one unit cost after discounts on the receipt. */
  price: number
  /** Shelf price before card/coupon discounts, when the receipt shows it. */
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

const Out = z.object({
  store: z.string(),
  date: z.string(),
  items: z.array(z.object({
    name: z.string(),
    receipt_text: z.string(),
    size: z.string(),
    unit_price: z.number(),
    regular_unit_price: z.number(),
    quantity: z.number(),
  })),
  note: z.string(),
})

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['store', 'date', 'items', 'note'],
  properties: {
    store: { type: 'string', description: 'Store chain name, e.g. "Food Lion", "Sam’s Club", "Walmart". Empty if unknown.' },
    date: { type: 'string', description: 'Purchase date as YYYY-MM-DD, or empty string if not shown.' },
    items: {
      type: 'array',
      description: 'Every grocery/food line item. Skip totals, tax, bag fees, payment and loyalty summary lines.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'receipt_text', 'size', 'unit_price', 'regular_unit_price', 'quantity'],
        properties: {
          name: { type: 'string', description: 'Plain readable product name, expanding receipt abbreviations, e.g. "FL GRD BF 93/7" -> "Food Lion 93% lean ground beef". Do not guess a brand that is not indicated.' },
          receipt_text: { type: 'string', description: 'The line exactly as printed.' },
          size: { type: 'string', description: 'Package size if printed or obvious from the text (e.g. "1 lb", "32 oz", "2.13 lb" for weighed items). Empty if unknown.' },
          unit_price: { type: 'number', description: 'Price paid for ONE unit after any discount printed for that item (card savings, coupons). For weighed items, the price of the whole weighed package.' },
          regular_unit_price: { type: 'number', description: 'Price for one unit before those discounts, if the receipt shows it; otherwise same as unit_price.' },
          quantity: { type: 'number', description: 'How many units were bought (1 if not shown).' },
        },
      },
    },
    note: { type: 'string', description: 'Short note if parts were unreadable or cut off; otherwise empty.' },
  },
}

const SYSTEM = `You read grocery receipts and online order summaries for a personal food app that tracks what groceries cost.
Extract each food or grocery item with what one unit cost. Receipts abbreviate heavily; expand names into plain English the user will recognize, but never invent details that aren't there. Apply discounts printed directly under an item (card savings, coupons) to that item. Ignore subtotal, tax, totals, bag fees, payment and rewards summary lines.`

function splitDataUrl(d: string): { mediaType: string; base64: string } | undefined {
  const m = d.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/)
  return m ? { mediaType: m[1], base64: m[2] } : undefined
}

export async function readReceipt(input: { images?: string[]; text?: string }): Promise<ReceiptResult> {
  const images = (input.images ?? []).slice(0, 6).map(splitDataUrl).filter((x): x is { mediaType: string; base64: string } => !!x)
  const text = input.text?.trim().slice(0, 40_000)
  if (!images.length && !text) throw new ReceiptError('Add a photo of the receipt or paste its text.')
  if (!haveCredentials()) throw new ReceiptError('Reading receipts needs the Claude API key in .env.local.')

  type Img = { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'; data: string } }
  const content: Array<Img | { type: 'text'; text: string }> = images.map((i) => ({
    type: 'image',
    source: { type: 'base64', media_type: i.mediaType as Img['source']['media_type'], data: i.base64 },
  }))
  if (images.length > 1) content.push({ type: 'text', text: `Above: ${images.length} photos of the same receipt, in order.` })
  if (text) content.push({ type: 'text', text: `Receipt or order text:\n${text}` })
  content.push({ type: 'text', text: 'Extract the items.' })

  const client = new Anthropic()
  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  })
  const usage = usageOf(response.usage, `receipt (${images.length} photo${images.length === 1 ? '' : 's'})`)
  if (response.stop_reason === 'refusal') throw new ReceiptError('The AI declined to read this one.')
  const raw = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const parsed = Out.safeParse(JSON.parse(raw))
  if (!parsed.success) throw new ReceiptError('The AI returned something unexpected. Try again.')
  const o = parsed.data
  return {
    store: o.store,
    date: /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : undefined,
    items: o.items
      .filter((i) => i.unit_price > 0)
      .map((i) => ({
        name: i.name,
        receiptText: i.receipt_text || undefined,
        size: i.size || undefined,
        price: Math.round(i.unit_price * 100) / 100,
        regular: i.regular_unit_price > i.unit_price ? Math.round(i.regular_unit_price * 100) / 100 : undefined,
        quantity: i.quantity > 0 ? i.quantity : 1,
      })),
    note: o.note || undefined,
    usage,
  }
}

export async function handleReceiptRequest(body: unknown, passcode?: string | null): Promise<{ status: number; json: unknown }> {
  const required = passcodeRequired()
  if (required && passcode !== required) return { status: 401, json: { error: 'This app’s AI tools are locked. Enter the passcode in Settings.' } }
  try {
    const b = (body ?? {}) as { images?: string[]; text?: string }
    return { status: 200, json: await readReceipt({ images: b.images, text: b.text }) }
  } catch (e) {
    if (e instanceof ReceiptError) return { status: 400, json: { error: e.message } }
    if (e instanceof Anthropic.AuthenticationError) return { status: 500, json: { error: 'The Claude API key on the server is invalid.' } }
    if (e instanceof Anthropic.RateLimitError) return { status: 429, json: { error: 'Too many requests at once. Try again in a minute.' } }
    if (e instanceof Anthropic.APIError) return { status: 502, json: { error: `The AI service had a problem (${e.status}). Try again.` } }
    console.error('receipt failed', e)
    return { status: 500, json: { error: 'Something went wrong reading that receipt.' } }
  }
}
