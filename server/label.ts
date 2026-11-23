/**
 * Reads a Nutrition Facts label from a photo: serving size, servings per container,
 * calories, protein, carbs, fat. For products whose store has no nutrition data feed.
 */
import { passcodeRequired } from './gate.js'
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { haveCredentials } from './tidy.js'
import { usageOf } from './usage.js'
import type { AIUsage } from './usage.js'

export class LabelError extends Error {}

export interface LabelResult {
  serving: string
  servingsPerContainer?: string
  calories: number
  protein: number
  carbs: number
  fat: number
  note?: string
  usage?: AIUsage
}

const Out = z.object({
  found: z.boolean(),
  serving_size: z.string(),
  servings_per_container: z.string(),
  calories: z.number(),
  protein_g: z.number(),
  total_carbohydrate_g: z.number(),
  total_fat_g: z.number(),
  note: z.string(),
})

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['found', 'serving_size', 'servings_per_container', 'calories', 'protein_g', 'total_carbohydrate_g', 'total_fat_g', 'note'],
  properties: {
    found: { type: 'boolean', description: 'True only if a Nutrition Facts panel is readable in the photo.' },
    serving_size: { type: 'string', description: 'Serving size exactly as printed, e.g. "2 oz (56g)", "3 slices (57g)", "1 slice (19g)".' },
    servings_per_container: { type: 'string', description: 'Servings per container as printed, e.g. "8", "about 6", "varied". Empty if not shown.' },
    calories: { type: 'number', description: 'Calories per serving.' },
    protein_g: { type: 'number' },
    total_carbohydrate_g: { type: 'number' },
    total_fat_g: { type: 'number' },
    note: { type: 'string', description: 'Short note if something was hard to read; otherwise empty.' },
  },
}

const SYSTEM = `You read Nutrition Facts labels from photos for a personal food app. Copy the numbers exactly as printed for one serving (use the per-serving column if there are two). Never estimate a number you cannot read; if the panel isn't readable, set found to false.`

export async function readLabel(image: string): Promise<LabelResult> {
  const m = image?.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/)
  if (!m) throw new LabelError('Add a photo of the Nutrition Facts label.')
  if (!haveCredentials()) throw new LabelError('Reading labels needs the Claude API key in .env.local.')
  const client = new Anthropic()
  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: m[1] as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif', data: m[2] } },
        { type: 'text', text: 'Read this Nutrition Facts label.' },
      ],
    }],
  })
  const usage = usageOf(response.usage, 'nutrition label')
  if (response.stop_reason === 'refusal') throw new LabelError('The AI declined to read this one.')
  const raw = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  const parsed = Out.safeParse(JSON.parse(raw))
  if (!parsed.success) throw new LabelError('The AI returned something unexpected. Try again.')
  const o = parsed.data
  if (!o.found || !o.serving_size) throw new LabelError(o.note || 'Couldn’t find a Nutrition Facts label in that photo. Try a closer, flatter shot.')
  return {
    serving: o.serving_size, servingsPerContainer: o.servings_per_container || undefined,
    calories: o.calories, protein: o.protein_g, carbs: o.total_carbohydrate_g, fat: o.total_fat_g, note: o.note || undefined, usage,
  }
}

export async function handleLabelRequest(body: unknown, passcode?: string | null): Promise<{ status: number; json: unknown }> {
  const required = passcodeRequired()
  if (required && passcode !== required) return { status: 401, json: { error: 'This app’s AI tools are locked. Enter the passcode in Settings.' } }
  try {
    const b = (body ?? {}) as { image?: string }
    return { status: 200, json: await readLabel(String(b.image ?? '')) }
  } catch (e) {
    if (e instanceof LabelError) return { status: 400, json: { error: e.message } }
    if (e instanceof Anthropic.AuthenticationError) return { status: 500, json: { error: 'The Claude API key on the server is invalid.' } }
    if (e instanceof Anthropic.RateLimitError) return { status: 429, json: { error: 'Too many requests at once. Try again in a minute.' } }
    if (e instanceof Anthropic.APIError) return { status: 502, json: { error: `The AI service had a problem (${e.status}). Try again.` } }
    console.error('label failed', e)
    return { status: 500, json: { error: 'Something went wrong reading that label.' } }
  }
}
