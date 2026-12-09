import crypto from 'node:crypto'

export const TICKET_TTL_MS = 10 * 60_000

function sign(eventId: string, expiresAt: number, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`ticket:${eventId}:${expiresAt}`)
    .digest('base64url')
    .slice(0, 22)
}

export function makeTicket(eventId: string, secret: string, now: number = Date.now()): string {
  const expiresAt = now + TICKET_TTL_MS
  return `${eventId}.${expiresAt}.${sign(eventId, expiresAt, secret)}`
}

export function verifyTicket(
  eventId: string,
  secret: string,
  ticket: string,
  now: number = Date.now(),
): boolean {
  const parts = ticket.split('.')
  if (parts.length !== 3) return false
  const [ticketEventId, expiresRaw, signature] = parts
  const expiresAt = Number(expiresRaw)
  if (ticketEventId !== eventId || !Number.isInteger(expiresAt)) return false
  if (expiresAt < now) return false
  const expected = sign(eventId, expiresAt, secret)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
