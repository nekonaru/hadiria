import { redirect } from 'next/navigation'
import { getStore } from '@/lib/db'
import type { User } from '@/lib/db/types'
import { getSessionUserId } from './session'

export async function getCurrentUser(): Promise<User | null> {
  const userId = await getSessionUserId()
  if (!userId) return null
  return getStore().findUserById(userId)
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}
