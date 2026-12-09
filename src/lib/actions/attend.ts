'use server'

import crypto from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getStore } from '@/lib/db'
import { DuplicateIdentityError } from '@/lib/db/types'
import { displayNameFor, validateAnswers } from '@/lib/events/schema'
import { formatTime } from '@/lib/format'
import { makeProofToken } from '@/lib/proof/token'
import { verifyTicket } from '@/lib/qr/ticket'
import { rateLimit } from '@/lib/rate-limit'

export interface AttendState {
  error?: string
}

const DEVICE_COOKIE = 'hadiria_device'

export async function attendAction(
  eventId: string,
  _prev: AttendState,
  formData: FormData,
): Promise<AttendState> {
  const store = getStore()
  const event = await store.getEvent(eventId)
  if (!event) return { error: 'Event tidak ditemukan.' }

  const ticket = String(formData.get('ticket') ?? '')
  if (!verifyTicket(event.id, event.qrSecret, ticket)) {
    return { error: 'Sesi absen kedaluwarsa. Scan ulang QR di layar, lalu isi lagi.' }
  }

  const now = new Date()
  if (event.status === 'draft' || now < new Date(event.openAt)) {
    return { error: `Absen belum dibuka. Dibuka pukul ${formatTime(event.openAt)}.` }
  }
  if (event.status === 'closed' || now > new Date(event.closeAt)) {
    return { error: 'Absen sudah ditutup. Hubungi panitia.' }
  }

  const headerStore = await headers()
  const ip = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const limit = rateLimit(`attend:${ip}:${event.id}`, 30, 60_000)
  if (!limit.ok) {
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfter} detik.` }
  }

  const raw: Record<string, string> = {}
  for (const field of event.formSchema) {
    raw[field.key] = String(formData.get(field.key) ?? '')
  }
  const checked = validateAnswers(event.formSchema, raw)
  if (!checked.ok) return { error: checked.error }

  const cookieStore = await cookies()
  let deviceId = cookieStore.get(DEVICE_COOKIE)?.value
  if (!deviceId) {
    deviceId = crypto.randomUUID()
    cookieStore.set(DEVICE_COOKIE, deviceId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  }

  const displayName = displayNameFor(event.formSchema, checked.data)
  const identityValue = event.identityField ? checked.data[event.identityField] ?? null : null

  let checkedInAt: string
  try {
    const attendance = await store.createAttendance({
      eventId: event.id,
      data: checked.data,
      displayName,
      identityValue,
      method: 'qr',
      deviceId,
    })
    checkedInAt = attendance.checkedInAt
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      return {
        error: `Kamu sudah tercatat hadir untuk event ini${identityValue ? ` (${identityValue})` : ''}.`,
      }
    }
    return { error: 'Data belum terkirim. Periksa koneksi lalu coba lagi.' }
  }

  const proofToken = makeProofToken({
    eventId: event.id,
    name: displayName,
    identity: identityValue ?? '',
    checkedInAt,
  })
  redirect(`/a/${event.id}/sukses?p=${encodeURIComponent(proofToken)}`)
}
