'use server'

import crypto from 'node:crypto'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { generateInviteToken, hashInviteToken } from '@/lib/auth/invite'
import { createSession, destroySession } from '@/lib/auth/session'
import { requireUser } from '@/lib/auth/dal'
import { appUrl } from '@/lib/env'
import { getStore } from '@/lib/db'

export interface UserState {
  error?: string
  success?: string
}

export async function createUserAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const current = await requireUser()
  if (current.role !== 'admin') return { error: 'Hanya admin yang bisa menambah pengguna.' }

  const name = String(formData.get('name') ?? '').trim()
  const username = String(formData.get('username') ?? '').trim().toLowerCase()
  const typedPassword = String(formData.get('password') ?? '')
  const password = typedPassword || crypto.randomBytes(9).toString('base64url').slice(0, 12)

  if (!name) return { error: 'Nama wajib diisi.' }
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return { error: 'Username 3-30 karakter: huruf kecil, angka, titik, garis bawah atau strip.' }
  }
  if (password.length < 8) return { error: 'Password minimal 8 karakter.' }

  const store = getStore()
  if (await store.findUserByUsername(username)) return { error: 'Username sudah dipakai.' }

  await store.createUser({
    name,
    username,
    passwordHash: await hashPassword(password),
    role: 'panitia',
  })
  revalidatePath('/users')
  return {
    success: typedPassword
      ? `Pengguna ${username} ditambahkan.`
      : `Pengguna ${username} ditambahkan. Password sementara: ${password}. Catat sekarang, tidak ditampilkan lagi.`,
  }
}

export async function deleteUserAction(formData: FormData): Promise<void> {
  const current = await requireUser()
  if (current.role !== 'admin') return
  const id = String(formData.get('userId') ?? '')
  if (!id || id === current.id) return

  const store = getStore()
  const target = await store.findUserById(id)
  if (!target) return
  if (target.role === 'admin') {
    const admins = (await store.listUsers()).filter((user) => user.role === 'admin')
    if (admins.length <= 1) return
  }

  const events = await store.listEvents(id)
  for (const event of events) {
    await store.deleteEvent(event.id)
  }
  await store.clearAttendanceInputBy(id)
  await store.deleteUser(id)
  revalidatePath('/users')
  revalidatePath('/dashboard')
}

export async function changePasswordAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const user = await requireUser()
  const currentPassword = String(formData.get('current') ?? '')
  const next = String(formData.get('next') ?? '')
  const confirm = String(formData.get('confirm') ?? '')

  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    return { error: 'Password saat ini salah.' }
  }
  if (next.length < 8) return { error: 'Password baru minimal 8 karakter.' }
  if (next !== confirm) return { error: 'Konfirmasi password tidak sama.' }

  const passwordHash = await hashPassword(next)
  await getStore().updateUserPassword(user.id, passwordHash)
  // Revoke every other device, then reissue this one with the new hash and
  // version so the current user is not logged out by their own change.
  const nextVersion = (user.sessionVersion ?? 0) + 1
  await getStore().bumpSessionVersion(user.id)
  await createSession(user.id, passwordHash, nextVersion)
  return { success: 'Password diperbarui. Perangkat lain sudah dikeluarkan.' }
}

export async function updateProfileAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const user = await requireUser()
  const name = String(formData.get('name') ?? '').trim()
  const username = String(formData.get('username') ?? '').trim().toLowerCase()

  if (!name) return { error: 'Nama wajib diisi.' }
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return { error: 'Username 3-30 karakter: huruf kecil, angka, titik, garis bawah atau strip.' }
  }
  const store = getStore()
  const existing = await store.findUserByUsername(username)
  if (existing && existing.id !== user.id) return { error: 'Username sudah dipakai.' }

  await store.updateUserProfile(user.id, { name, username })
  return { success: 'Profil diperbarui.' }
}

export async function setUserRoleAction(formData: FormData): Promise<void> {
  const current = await requireUser()
  if (current.role !== 'admin') return
  const id = String(formData.get('userId') ?? '')
  const role = formData.get('role') === 'admin' ? 'admin' : 'panitia'
  if (!id) return

  const store = getStore()
  const target = await store.findUserById(id)
  if (!target) return
  if (target.role === 'admin' && role === 'panitia') {
    const admins = (await store.listUsers()).filter((user) => user.role === 'admin')
    if (admins.length <= 1) return
  }
  await store.setUserRole(id, role)
  revalidatePath('/users')
}

export async function resetUserPasswordAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const current = await requireUser()
  if (current.role !== 'admin') return { error: 'Hanya admin yang bisa mereset password.' }
  const id = String(formData.get('userId') ?? '')
  if (!id) return { error: 'Pengguna tidak ditemukan.' }
  if (id === current.id) return { error: 'Ganti password sendiri lewat halaman Akun.' }
  const store = getStore()
  const target = await store.findUserById(id)
  if (!target) return { error: 'Pengguna tidak ditemukan.' }
  const temporary = crypto.randomBytes(9).toString('base64url').slice(0, 12)
  await store.updateUserPassword(id, await hashPassword(temporary))
  // Invalidate the target's existing sessions with the new password.
  await store.bumpSessionVersion(id)
  return {
    success: `Password sementara untuk ${target.username}: ${temporary}. Catat sekarang, tidak ditampilkan lagi.`,
  }
}

export async function createInviteAction(
  _prev: UserState,
  _formData: FormData,
): Promise<UserState> {
  void _prev
  void _formData
  const current = await requireUser()
  if (current.role !== 'admin') return { error: 'Hanya admin yang bisa membuat undangan.' }
  const token = generateInviteToken()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  await getStore().createInvite({
    tokenHash: hashInviteToken(token),
    createdBy: current.id,
    expiresAt,
  })
  const headerStore = await headers()
  const origin =
    appUrl() ?? `${headerStore.get('x-forwarded-proto') ?? 'http'}://${headerStore.get('host')}`
  return {
    success: `Tautan undangan: ${origin}/undang?p=${token} (berlaku 7 hari, sekali pakai).`,
  }
}

export async function acceptInviteAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const token = String(formData.get('token') ?? '')
  const name = String(formData.get('name') ?? '').trim()
  const username = String(formData.get('username') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  if (!token) return { error: 'Tautan undangan tidak valid.' }
  const invite = await getStore().getInviteByHash(hashInviteToken(token))
  if (!invite || invite.usedAt || new Date(invite.expiresAt).getTime() < Date.now()) {
    return { error: 'Tautan undangan tidak valid, sudah dipakai, atau kedaluwarsa.' }
  }
  if (!name) return { error: 'Nama wajib diisi.' }
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return { error: 'Username 3-30 karakter: huruf kecil, angka, titik, garis bawah atau strip.' }
  }
  if (password.length < 8) return { error: 'Password minimal 8 karakter.' }
  const store = getStore()
  if (await store.findUserByUsername(username)) return { error: 'Username sudah dipakai.' }
  const passwordHash = await hashPassword(password)
  const user = await store.createUser({ name, username, passwordHash, role: 'panitia' })
  // Reserve the invite atomically: a concurrent request with the same token
  // sees used_at set and loses here, so its fresh account is rolled back.
  const reserved = await store.markInviteUsed(invite.id)
  if (!reserved) {
    await store.deleteUser(user.id)
    return { error: 'Tautan undangan sudah dipakai. Minta tautan baru ke admin.' }
  }
  await createSession(user.id, passwordHash, 0)
  redirect('/dashboard')
}

export async function revokeAllSessionsAction(): Promise<void> {
  const user = await requireUser()
  await getStore().bumpSessionVersion(user.id)
  await destroySession()
  redirect('/login')
}
