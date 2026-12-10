'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { verifyPassword } from '@/lib/auth/password'
import { createSession, destroySession } from '@/lib/auth/session'
import { getStore } from '@/lib/db'
import { rateLimit } from '@/lib/shared/rate-limit'
import { logEvent } from '@/lib/logger'

export interface AuthState {
  error?: string
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get('username') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  if (!username || !password) {
    return { error: 'Username dan password wajib diisi.' }
  }

  const headerStore = await headers()
  const ip = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const limit = await rateLimit(`login:${ip}:${username}`, 8, 60_000)
  if (!limit.ok) {
    logEvent('rate_limited', { scope: 'login' })
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfter} detik.` }
  }

  const user = await getStore().findUserByUsername(username)
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    logEvent('login_failed', { reason: 'bad_credentials' })
    return { error: 'Username atau password salah.' }
  }

  await createSession(user.id)
  redirect('/dashboard')
}

export async function logoutAction(): Promise<void> {
  await destroySession()
  redirect('/login')
}
