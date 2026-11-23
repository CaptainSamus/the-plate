// Vercel serverless function: POST /api/kroger (store search and live prices)
// Set KROGER_CLIENT_ID and KROGER_CLIENT_SECRET in the Vercel project's environment variables.
import { handleKrogerRequest } from '../server/kroger.js'
import { checkCaller } from '../server/gate.js'

export const config = { maxDuration: 30 }

export async function POST(request: Request): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }
  const { status, json } = (await checkCaller(request.headers.get('authorization'))) ?? (await handleKrogerRequest(body, request.headers.get('x-plate-passcode')))
  return Response.json(json, { status })
}
