'use server'

import crypto from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { DuplicateIdentityError } from '@/lib/db/errors'
import { getStore } from '@/lib/db'
import { displayNameFor, readAnswers, validateAnswers } from '@/lib/events/schema'
import { identityKeyFor } from '@/lib/events/identity'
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

  const sessionIdRaw = String(formData.get('sessionId') ?? '')
  let sessionId: string | null = null
  const sessions = await store.listSessions(event.id)
  if (sessionIdRaw) {
    const session = sessions.find((candidate) => candidate.id === sessionIdRaw)
    if (!session) {
      return { error: 'Sesi absen tidak ditemukan. Muat ulang halaman.' }
    }
    if (now < new Date(session.openAt) || now > new Date(session.closeAt)) {
      return { error: `Sesi ${session.name} sedang tidak dibuka.` }
    }
    sessionId = session.id
  } else if (sessions.length > 0) {
    return { error: 'Sesi absen sedang tidak dibuka. Hubungi panitia.' }
  }

  const clientUuidRaw = String(formData.get('client_uuid') ?? '')
  const clientUuid = clientUuidRaw && clientUuidRaw.length <= 64 ? clientUuidRaw : null
  const eventIdValue = event.id
  const identityKey = identityKeyFor(event, sessionId, identityValue)

  function proofFor(row: {
    displayName: string
    identityValue: string | null
    checkedInAt: string
    status?: string
  }): string {
    return makeProofToken({
      eventId: eventIdValue,
      name: row.displayName,
      identity: row.identityValue ?? '',
      checkedInAt: row.checkedInAt,
    })
  }

  function finishRedirect(
    row: {
      displayName: string
      identityValue: string | null
      checkedInAt: string
      status?: string
    },
    variant: 'fresh' | 'already',
    position?: number,
  ): never {
    if (row.status === 'waitlist') {
      const positionSuffix = position ? `&pos=${position}` : ''
      if (isKiosk) redirect(`/events/${eventIdValue}/kiosk?done=1&antre=1${positionSuffix}`)
      redirect(`/a/${eventIdValue}/sukses?antre=1${positionSuffix}`)
    }
    const token = proofFor(row)
    if (isKiosk) {
      if (variant === 'already') redirect(`/events/${eventIdValue}/kiosk?done=1&sudah=1`)
      redirect(`/events/${eventIdValue}/kiosk?done=1`)
    }
    redirect(
      `/a/${eventIdValue}/sukses?p=${encodeURIComponent(token)}${variant === 'already' ? '&sudah=1' : ''}`,
    )
  }

  async function waitlistPositionFor(
    row: { checkedInAt: string },
    rowSessionId: string | null,
  ): Promise<number | undefined> {
    try {
      const rows = await store.listAttendances(eventIdValue, {
        limit: 5000,
        status: 'waitlist',
        sessionId: rowSessionId ?? undefined,
      })
      const older = rows.filter((candidate) => candidate.checkedInAt < row.checkedInAt).length
      return older + 1
    } catch {
      return undefined
    }
  }

  let status: 'present' | 'waitlist' = 'present'
  if (event.capacity != null) {
    const presentCount = await store.countAttendances(event.id, {
      sessionId: sessionId ?? undefined,
    })
    if (presentCount >= event.capacity) {
      if (!event.waitlistEnabled) {
        return { error: 'Kuota kehadiran sesi ini sudah penuh. Hubungi panitia.' }
      }
      status = 'waitlist'
    }
  }

  let createdAttendance: Awaited<ReturnType<typeof store.createAttendance>> | null = null
  const capacity = event.capacity ?? null
  const waitlistEnabled = Boolean(event.waitlistEnabled)
  try {
    createdAttendance = await store.createAttendance({
      eventId: event.id,
      data: checked.data,
      displayName,
      identityValue,
      method: 'qr',
      // Kiosk submissions share one device by design; flagging by device
      // would mark nearly everyone, so they record no device id at all.
      deviceId: isKiosk ? undefined : deviceId,
      sessionId,
      clientUuid,
      status,
      identityKey,
    })
    if (createdAttendance.status === 'present' && capacity !== null) {
      // Two simultaneous submissions can both pass the pre-check. Reconcile
      // after insert so the seat count never stays over capacity.
      const after = await store.countAttendances(event.id, { sessionId: sessionId ?? undefined })
      if (after > capacity) {
        if (waitlistEnabled) {
          const moved = await store.updateAttendance(createdAttendance.id, { status: 'waitlist' })
          if (moved) createdAttendance = moved
        } else {
          await store.deleteAttendance(createdAttendance.id)
          return { error: 'Kuota kehadiran sesi ini sudah penuh. Hubungi panitia.' }
        }
      }
    }
    try {
      await store.recordAudit({
        eventId: event.id,
        attendanceId: createdAttendance.id,
        actorId: null,
        action: 'created-qr',
        detail: createdAttendance.displayName,
      })
    } catch {
      // Audit is best-effort.
    }
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      if (clientUuid) {
        const retried = await store
          .getAttendanceByClientUuid(event.id, clientUuid)
          .catch(() => null)
        if (retried) {
          const position =
            retried.status === 'waitlist'
              ? await waitlistPositionFor(retried, sessionId)
              : undefined
          finishRedirect(retried, 'already', position)
        }
      }
      if (identityValue) {
        const existing = await store
          .getAttendanceByIdentity(
            event.id,
            identityValue,
            event.identityScope === 'session' ? sessionId ?? undefined : undefined,
          )
          .catch(() => null)
        if (existing) {
          logEvent('attend_rejected', { eventId: event.id, reason: 'duplicate' })
          const position =
            existing.status === 'waitlist'
              ? await waitlistPositionFor(existing, sessionId)
              : undefined
          finishRedirect(existing, 'already', position)
        }
      }
      logEvent('attend_rejected', { eventId: event.id, reason: 'duplicate' })
      return {
        error: `Kamu sudah tercatat hadir untuk event ini${identityValue ? ` (${identityValue})` : ''}.`,
      }
    }
    return { error: 'Data belum terkirim. Periksa koneksi lalu coba lagi.' }
  }
  if (createdAttendance) {
    const position =
      createdAttendance.status === 'waitlist'
        ? await waitlistPositionFor(createdAttendance, sessionId)
        : undefined
    finishRedirect(createdAttendance, 'fresh', position)
  }
  return { error: 'Data belum terkirim. Periksa koneksi lalu coba lagi.' }
}
