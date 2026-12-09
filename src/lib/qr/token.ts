import crypto from 'node:crypto'

export const SLOT_MS = 30_000

export function currentSlot(now: number = Date.now()): number {
  return Math.floor(now / SLOT_MS)
}

function sign(eventId: string, slot: number, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`qr:${eventId}:${slot}`)
    .digest('base64url')
    .slice(0, 22)
}

export function makeQrToken(eventId: string, secret: string, now: number = Date.now()): string {
  const slot = currentSlot(now)
  return `${slot}.${sign(eventId, slot, secret)}`
}

export function verifyQrToken(
  eventId: string,
  secret: string,
  token: string,
  now: number = Date.now(),
): boolean {
  const [slotRaw, signature] = token.split('.')
  const slot = Number(slotRaw)
  if (!Number.isInteger(slot) || !signature) return false
  const current = currentSlot(now)
  if (slot !== current && slot !== current - 1) return false
  const expected = sign(eventId, slot, secret)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export function secondsLeftInSlot(now: number = Date.now()): number {
  return Math.ceil((SLOT_MS - (now % SLOT_MS)) / 1000)
}
