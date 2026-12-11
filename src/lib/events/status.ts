import type { EventRecord } from '@/lib/db/types'

export function effectiveEventStatus(
  event: Pick<EventRecord, 'status' | 'closeAt'>,
  now: Date = new Date(),
): EventRecord['status'] {
  if (event.status === 'open' && now.getTime() > new Date(event.closeAt).getTime()) {
    return 'closed'
  }
  return event.status
}

export function isPastClose(
  event: Pick<EventRecord, 'status' | 'closeAt'>,
  now: Date = new Date(),
): boolean {
  return event.status === 'open' && now.getTime() > new Date(event.closeAt).getTime()
}

export function pickActiveSession<T extends { openAt: string; closeAt: string }>(
  sessions: T[],
  now: Date = new Date(),
): T | null {
  return (
    sessions.find(
      (session) =>
        now.getTime() >= new Date(session.openAt).getTime() &&
        now.getTime() <= new Date(session.closeAt).getTime(),
    ) ?? null
  )
}
