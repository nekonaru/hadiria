import crypto from 'node:crypto'

export interface ProofData {
  eventId: string
  name: string
  identity: string
  checkedInAt: string
}

const TTL_MS = 24 * 60 * 60 * 1000

function getSecret(): string {
  const secret = process.env.APP_SECRET
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('APP_SECRET must be set in production')
  }
  return 'hadiria-dev-secret'
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(`proof:${payload}`).digest('base64url')
}

export function makeProofToken(data: ProofData, now: number = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: now + TTL_MS })).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function verifyProofToken(token: string, now: number = Date.now()): ProofData | null {
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const expected = sign(payload)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Partial<ProofData> & {
      exp?: number
    }
    if (!parsed.eventId || !parsed.name || !parsed.exp || parsed.exp < now) return null
    return {
      eventId: parsed.eventId,
      name: parsed.name,
      identity: parsed.identity ?? '',
      checkedInAt: parsed.checkedInAt ?? '',
    }
  } catch {
    return null
  }
}
