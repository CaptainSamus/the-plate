// Vercel serverless function: POST /api/import-recipe
// Set ANTHROPIC_API_KEY (and optionally IMPORT_PASSCODE) in the Vercel project's environment variables.
import { handleImportRequest } from '../server/recipe.js'
import { checkCaller } from '../server/gate.js'

export const config = { maxDuration: 60 }

export async function POST(request: Request): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }
  const { status, json } = (await checkCaller(request.headers.get('authorization'))) ?? (await handleImportRequest(body, request.headers.get('x-plate-passcode')))
  return Response.json(json, { status })
}
