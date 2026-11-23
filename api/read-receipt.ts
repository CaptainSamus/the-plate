// Vercel serverless function: POST /api/read-receipt
import { handleReceiptRequest } from '../server/receipt.js'
import { checkCaller } from '../server/gate.js'

export const config = { maxDuration: 60 }

export async function POST(request: Request): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }
  const { status, json } = (await checkCaller(request.headers.get('authorization'))) ?? (await handleReceiptRequest(body, request.headers.get('x-plate-passcode')))
  return Response.json(json, { status })
}
