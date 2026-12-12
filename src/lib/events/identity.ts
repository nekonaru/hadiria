import type { EventRecord } from '@/lib/db/types'

export type IdentityScope = 'event' | 'session'

// The uniqueness key is event-wide by default. When an event opts into
// per-session identity, the session id is part of the key so the same person
// can check in on each day while the database still enforces one row per key.
export function identityKeyFor(
  event: Pick<EventRecord, 'identityScope'>,
  sessionId: string | null,
  identityValue: string | null,
): string | null {
  if (!identityValue) return null
  if (event.identityScope === 'session' && sessionId) {
    return `${identityValue}::${sessionId}`
  }
  return identityValue
}
