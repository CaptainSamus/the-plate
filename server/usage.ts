/** What one Claude call cost, from the token counts the API reports. */
export interface AIUsage {
  inputTokens: number
  outputTokens: number
  /** US dollars at Claude Opus 5.5 list prices. */
  costUsd: number
}

// Claude Opus 5.5: $4 per million input tokens, $20 per million output tokens (thinking counts as output).
const IN_PER_TOKEN = 4 / 1_000_000
const OUT_PER_TOKEN = 20 / 1_000_000

export function usageOf(u: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }, label: string): AIUsage {
  const input = u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
  const costUsd = u.input_tokens * IN_PER_TOKEN + u.output_tokens * OUT_PER_TOKEN
    + (u.cache_read_input_tokens ?? 0) * 0.2 / 1_000_000 + (u.cache_creation_input_tokens ?? 0) * 5 / 1_000_000
  console.log(`[ai] ${label}: ${input} in / ${u.output_tokens} out ≈ $${costUsd.toFixed(4)}`)
  return { inputTokens: input, outputTokens: u.output_tokens, costUsd }
}
