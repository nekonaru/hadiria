import { getStore } from '@/lib/db'
import type { EventRecord, User } from '@/lib/db/types'

export {
  effectiveEventStatus,
  isPastClose,
  pickActiveSession,
} from './status'

export async function canAccessEvent(user: User, event: EventRecord): Promise<boolean> {
  if (user.role === 'admin' || event.createdBy === user.id) return true
  const members = await getStore().listEventMembers(event.id)
  return members.some((member) => member.userId === user.id)
}

export async function isEventOwnerOrAdmin(user: User, event: EventRecord): Promise<boolean> {
  return user.role === 'admin' || event.createdBy === user.id
}
