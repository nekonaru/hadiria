'use server'

import { revalidatePath } from 'next/cache'
import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { requireUser } from '@/lib/auth/dal'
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
  const password = String(formData.get('password') ?? '')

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
  return { success: `Pengguna ${username} ditambahkan.` }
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

  await getStore().updateUserPassword(user.id, await hashPassword(next))
  return { success: 'Password diperbarui.' }
}
