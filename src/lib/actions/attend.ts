'use server'

import crypto from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { DuplicateIdentityError } from '@/lib/db/errors'
import { getStore } from '@/lib/db'
import { displayNameFor, readAnswers, validateAnswers } from '@/lib/events/schema'
import { formatTime } from '@/lib/shared/format'
import { makeProofToken } from '@/lib/proof/token'
import { verifyTicket } from '@/lib/qr/ticket'
import { isProduction } from '@/lib/env'
import { rateLimit } from '@/lib/shared/rate-limit'
import { logEvent } from '@/lib/logger'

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
    logEvent('attend_rejected', { eventId: event.id, reason: 'invalid_ticket' })
    return { error: 'Sesi absen kedaluwarsa. Scan ulang QR di layar, lalu isi lagi.' }
  }

  const now = new Date()
  if (event.status === 'draft' || now < new Date(event.openAt)) {
    return { error: `Absen belum dibuka. Dibuka pukul ${formatTime(event.openAt)}.` }
  }
  if (event.status === 'closed' || now > new Date(event.closeAt)) {
    return { error: 'Absen sudah ditutup. Hubungi panitia.' }
  }

  const isKiosk = String(formData.get('kiosk') ?? '') === event.id

  const cookieStore = await cookies()
  let deviceId = cookieStore.get(DEVICE_COOKIE)?.value
  if (!deviceId) {
    deviceId = crypto.randomUUID()
    cookieStore.set(DEVICE_COOKIE, deviceId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction(),
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  }

  const headerStore = await headers()
  const ip = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  // A generous per-IP ceiling stops floods without blocking a whole campus
  // NAT at check-in rush. The per-device limit is tighter, and skipped on
  // kiosk devices where one browser legitimately serves many people.
  const ipLimit = await rateLimit(`attend-ip:${ip}:${event.id}`, 600, 60_000)
  if (!ipLimit.ok) {
    return { error: `Terlalu banyak percobaan. Coba lagi dalam ${ipLimit.retryAfter} detik.` }
  }
  if (!isKiosk) {
    const deviceLimit = await rateLimit(`attend-device:${deviceId}:${event.id}`, 60, 60_000)
    if (!deviceLimit.ok) {
      return { error: `Terlalu banyak percobaan. Coba lagi dalam ${deviceLimit.retryAfter} detik.` }
    }
  }

  const checked = validateAnswers(event.formSchema, readAnswers(event.formSchema, formData))
  if (!checked.ok) return { error: checked.error }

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
      // Kiosk submissions share one device by design; flagging by device
      // would mark nearly everyone, so they record no device id at all.
      deviceId: isKiosk ? undefined : deviceId,
    })
    checkedInAt = attendance.checkedInAt
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      logEvent('attend_rejected', { eventId: event.id, reason: 'duplicate' })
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
  if (isKiosk) {
    redirect(`/events/${event.id}/kiosk?done=1`)
  }
  redirect(`/a/${event.id}/sukses?p=${encodeURIComponent(proofToken)}`)
}
