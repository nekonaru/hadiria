import { redirect } from 'next/navigation'
import { getStore } from '@/lib/db'
import type { User } from '@/lib/db/types'
import { getSessionUserId, passwordFingerprint } from './session'

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSessionUserId()
  if (!session) return null
  const user = await getStore().findUserById(session.userId)
  if (!user) return null
  // Sessions minted before a password change stop working: their stored
  // fingerprint no longer matches the current password hash.
  if (session.passwordFingerprint && session.passwordFingerprint !== passwordFingerprint(user.passwordHash)) {
    return null
  }
  if (session.sessionVersion !== undefined && session.sessionVersion !== (user.sessionVersion ?? 0)) {
    return null
  }
  // Cookies from before session versions existed count as version 0, so a
  // revoke-all still invalidates them.
  if (session.sessionVersion === undefined && (user.sessionVersion ?? 0) !== 0) {
    return null
  }
  return user
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
