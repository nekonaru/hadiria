import crypto from 'node:crypto'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'hadiria_session'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7

function getSecret(): string {
  const secret = process.env.APP_SECRET
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('APP_SECRET must be set in production')
  }
  return 'hadiria-dev-secret'
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url')
}

export async function createSession(userId: string): Promise<void> {
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: expiresAt })).toString('base64url')
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(COOKIE_NAME)?.value
  if (!raw) return null
  const [payload, signature] = raw.split('.')
  if (!payload || !signature) return null
  const expected = sign(payload)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
      uid?: string
      exp?: number
    }
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) return null
    return parsed.uid
  } catch {
    return null
  }
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}
