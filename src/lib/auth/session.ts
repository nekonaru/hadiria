import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { appSecret, isProduction } from '@/lib/env'

const MAX_AGE_SECONDS = 60 * 60 * 24 * 7

function cookieName(): string {
  return isProduction() ? '__Host-hadiria_session' : 'hadiria_session'
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', appSecret()).update(payload).digest('base64url')
}

export function passwordFingerprint(passwordHash: string): string {
  return crypto.createHash('sha256').update(passwordHash).digest('base64url').slice(0, 16)
}

export async function createSession(
  userId: string,
  passwordHash?: string,
  sessionVersion?: number,
): Promise<void> {
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      exp: expiresAt,
      ph: passwordHash ? passwordFingerprint(passwordHash) : undefined,
      sv: sessionVersion,
    }),
  ).toString('base64url')
  const cookieStore = await cookies()
  cookieStore.set(cookieName(), `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function getSessionUserId(): Promise<{
  userId: string
  passwordFingerprint?: string
  sessionVersion?: number
} | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(cookieName())?.value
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
      ph?: string
      sv?: number
    }
    if (!parsed.uid || !parsed.exp || parsed.exp < Date.now()) return null
    return { userId: parsed.uid, passwordFingerprint: parsed.ph, sessionVersion: parsed.sv }
  } catch {
    return null
  }
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(cookieName())
}
