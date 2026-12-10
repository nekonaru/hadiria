import { getStore } from '@/lib/db'
import type { EventRecord, User } from '@/lib/db/types'

export async function canAccessEvent(user: User, event: EventRecord): Promise<boolean> {
  if (user.role === 'admin' || event.createdBy === user.id) return true
  const members = await getStore().listEventMembers(event.id)
  return members.some((member) => member.userId === user.id)
}

export async function isEventOwnerOrAdmin(user: User, event: EventRecord): Promise<boolean> {
  return user.role === 'admin' || event.createdBy === user.id
}

export function pickActiveSession<T extends { openAt: string; closeAt: string }>(
  sessions: T[],
  now: Date = new Date(),
): T | null {
  return (
    sessions.find(
      (session) => now.getTime() >= new Date(session.openAt).getTime() && now.getTime() <= new Date(session.closeAt).getTime(),
    ) ?? null
  )
}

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
