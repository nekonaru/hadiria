'use server'

import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { DuplicateIdentityError } from '@/lib/db/errors'
import { Attendance, EventRecord, User } from '@/lib/db/types'
import {
  displayNameFor,
  isValidLocalDateTime,
  parseEventFormData,
  readAnswers,
  validateAnswers,
} from '@/lib/events/schema'
import { fromWibInputValue } from '@/lib/shared/format'
import { isProduction } from '@/lib/env'
import { parsePinnedCookie, PINNED_COOKIE } from '@/lib/shared/pinned'
import { findTemplate } from '@/lib/events/templates'
import { canAccessEvent, isEventOwnerOrAdmin } from '@/lib/events/access'
import { identityKeyFor } from '@/lib/events/identity'
import { formFieldSchema } from '@/lib/events/schema'

export interface EventFormState {
  error?: string
}

export interface ManualState {
  error?: string
  success?: string
  undo?: Attendance
}

async function loadOwnedEvent(id: string): Promise<{ user: User; event: EventRecord } | null> {
  const user = await requireUser()
  const event = await getStore().getEvent(id)
  if (!event) return null
  if (!(await canAccessEvent(user, event))) return null
  return { user, event }
}

async function loadStrictOwnedEvent(
  id: string,
): Promise<{ user: User; event: EventRecord } | null> {
  const user = await requireUser()
  const event = await getStore().getEvent(id)
  if (!event) return null
  if (!(await isEventOwnerOrAdmin(user, event))) return null
  return { user, event }
}

async function safeAudit(entry: Parameters<ReturnType<typeof getStore>['recordAudit']>[0]): Promise<void> {
  try {
    await getStore().recordAudit(entry)
  } catch {
    // Audit is best-effort; the attendance write already happened.
  }
}

async function resolveSessionId(
  eventId: string,
  raw: string,
): Promise<string | { error: string } | null> {
  if (!raw) return null
  const sessions = await getStore().listSessions(eventId)
  const session = sessions.find((candidate) => candidate.id === raw)
  if (!session) return { error: 'Sesi tidak ditemukan. Muat ulang halaman.' }
  const now = new Date()
  if (now < new Date(session.openAt) || now > new Date(session.closeAt)) {
    return { error: `Sesi ${session.name} sedang tidak dibuka.` }
  }
  return session.id
}

export async function createEventAction(
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const user = await requireUser()
  const parsed = parseEventFormData(formData)
  if (!parsed.ok) return { error: parsed.error }
  const input = parsed.value

  const event = await getStore().createEvent({
    title: input.title,
    description: input.description,
    location: input.location,
    eventDate: input.eventDate,
    openAt: fromWibInputValue(input.openAtLocal),
    closeAt: fromWibInputValue(input.closeAtLocal),
    qrMode: input.qrMode,
    qrSecret: crypto.randomBytes(32).toString('hex'),
    status: 'open',
    formSchema: input.formSchema,
    identityField: input.identityField,
    createdBy: user.id,
  })

  revalidatePath('/dashboard')
  redirect(`/events/${event.id}`)
}

export async function updateEventAction(
  eventId: string,
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const owned = await loadOwnedEvent(eventId)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  const parsed = parseEventFormData(formData)
  if (!parsed.ok) return { error: parsed.error }
  const input = parsed.value

  await getStore().updateEvent(eventId, {
    title: input.title,
    description: input.description,
    location: input.location,
    eventDate: input.eventDate,
    openAt: fromWibInputValue(input.openAtLocal),
    closeAt: fromWibInputValue(input.closeAtLocal),
    qrMode: input.qrMode,
    formSchema: input.formSchema,
    identityField: input.identityField,
  })

  revalidatePath('/dashboard')
  revalidatePath(`/events/${eventId}`)
  redirect(`/events/${eventId}`)
}

export async function setEventStatusAction(formData: FormData): Promise<void> {
  const id = String(formData.get('eventId') ?? '')
  const status = formData.get('status') === 'closed' ? 'closed' : 'open'
  const owned = await loadOwnedEvent(id)
  if (!owned) return
  await getStore().updateEvent(id, { status })
  revalidatePath('/dashboard')
  revalidatePath(`/events/${id}`)
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  const id = String(formData.get('eventId') ?? '')
  const owned = await loadStrictOwnedEvent(id)
  if (!owned) return
  await getStore().deleteEvent(id)
  revalidatePath('/dashboard')
  redirect('/dashboard')
}

export async function duplicateEventAction(formData: FormData): Promise<void> {
  const id = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(id)
  if (!owned) return
  const copyForm = formData.get('copyForm') === '1'
  const copyInfo = formData.get('copyInfo') === '1'
  if (!copyForm && !copyInfo) return
  const { user, event } = owned
  const now = new Date()
  const fallback = findTemplate('attendance')

  const copy = await getStore().createEvent({
    title: copyInfo ? `${event.title} (copy)`.slice(0, 120) : 'Event baru',
    description: copyInfo ? event.description : '',
    location: copyInfo ? event.location : '',
    eventDate: copyInfo ? event.eventDate : now.toISOString().slice(0, 10),
    openAt: copyInfo ? event.openAt : now.toISOString(),
    closeAt: copyInfo
      ? event.closeAt
      : new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString(),
    qrMode: copyInfo ? event.qrMode : 'dynamic',
    qrSecret: crypto.randomBytes(32).toString('hex'),
    status: 'draft',
    formSchema: copyForm ? event.formSchema : fallback.fields,
    identityField: copyForm ? event.identityField : fallback.identityField,
    createdBy: user.id,
  })
  revalidatePath('/dashboard')
  redirect(`/events/${copy.id}/edit`)
}

export async function togglePinnedEventAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get('eventId') ?? '')
  if (!eventId) return
  await requireUser()
  const cookieStore = await cookies()
  const current = parsePinnedCookie(cookieStore.get(PINNED_COOKIE)?.value)
  const next = current.includes(eventId)
    ? current.filter((id) => id !== eventId)
    : [eventId, ...current].slice(0, 50)
  cookieStore.set(PINNED_COOKIE, JSON.stringify(next), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath('/dashboard')
}

export async function closeAllEventsAction(): Promise<void> {
  const user = await requireUser()
  const events =
    user.role === 'admin' ? await getStore().listEvents(null) : await getStore().listAccessibleEvents(user.id)
  for (const event of events) {
    if (event.status === 'open') await getStore().updateEvent(event.id, { status: 'closed' })
  }
  revalidatePath('/dashboard')
}

export async function deleteClosedEventsAction(): Promise<void> {
  const user = await requireUser()
  const events = await getStore().listEvents(user.id)
  for (const event of events) {
    if (event.status === 'closed') await getStore().deleteEvent(event.id)
  }
  revalidatePath('/dashboard')
}

export async function manualAttendanceAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const id = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(id)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  const { user, event } = owned

  const checked = validateAnswers(
    event.formSchema,
    readAnswers(event.formSchema, formData, 'f_'),
  )
  if (!checked.ok) return { error: checked.error }

  const displayName = displayNameFor(event.formSchema, checked.data)
  const identityValue = event.identityField ? checked.data[event.identityField] ?? null : null
  const resolvedSession = await resolveSessionId(event.id, String(formData.get('sessionId') ?? ''))
  if (resolvedSession !== null && typeof resolvedSession === 'object') {
    return { error: resolvedSession.error }
  }
  const sessionId = resolvedSession
  const identityKey = identityKeyFor(event, sessionId, identityValue)
  const clientUuidRaw = String(formData.get('client_uuid') ?? '')
  const clientUuid = clientUuidRaw && clientUuidRaw.length <= 64 ? clientUuidRaw : null

  let status: 'present' | 'waitlist' = 'present'
  if (event.capacity != null) {
    const presentCount = await getStore().countAttendances(event.id, {
      sessionId: sessionId ?? undefined,
    })
    if (presentCount >= event.capacity) {
      if (!event.waitlistEnabled) {
        return { error: 'Kuota kehadiran event ini sudah penuh.' }
      }
      status = 'waitlist'
    }
  }

  try {
    const created = await getStore().createAttendance({
      eventId: event.id,
      data: checked.data,
      displayName,
      identityValue,
      method: 'manual',
      inputBy: user.id,
      sessionId,
      clientUuid,
      status,
      identityKey,
    })
    await safeAudit({
      eventId: event.id,
      attendanceId: created.id,
      actorId: user.id,
      action: 'created-manual',
      detail: displayName,
    })
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      return { error: `"${displayName}" sudah tercatat hadir di event ini.` }
    }
    return { error: 'Gagal menyimpan. Coba lagi.' }
  }

  revalidatePath(`/events/${event.id}`)
  return {
    success:
      status === 'waitlist'
        ? `${displayName} masuk daftar tunggu (kuota penuh).`
        : `${displayName} ditandai hadir.`,
  }
}

export async function deleteAttendanceAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const attendanceId = String(formData.get('attendanceId') ?? '')
  const eventId = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(eventId)
  if (!owned || !attendanceId) return { error: 'Data tidak ditemukan.' }
  const existing = await getStore().getAttendance(attendanceId)
  if (!existing || existing.eventId !== eventId) return { error: 'Baris tidak ada di event ini.' }
  const deleted = await getStore().deleteAttendance(attendanceId)
  if (!deleted) return { error: 'Baris tidak ditemukan.' }
  await safeAudit({
    eventId,
    attendanceId,
    actorId: owned.user.id,
    action: 'deleted',
    detail: deleted.displayName,
  })
  revalidatePath(`/events/${eventId}`)
  return { success: `Baris ${deleted.displayName} dihapus.`, undo: deleted }
}

export interface RestoreState {
  error?: string
}

export async function restoreAttendanceAction(
  _prev: RestoreState,
  formData: FormData,
): Promise<RestoreState> {
  const eventId = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(eventId)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  let parsed: Attendance
  try {
    parsed = JSON.parse(String(formData.get('attendance') ?? '{}')) as Attendance
  } catch {
    return { error: 'Data baris tidak valid. Muat ulang halaman.' }
  }
  const checked = validateAnswers(owned.event.formSchema, parsed.data ?? {})
  if (!checked.ok) return { error: checked.error }
  const checkedInAt = new Date(
    typeof parsed.checkedInAt === 'string' ? parsed.checkedInAt : '',
  )
  const inputBy =
    typeof parsed.inputBy === 'string' && (await getStore().findUserById(parsed.inputBy))
      ? parsed.inputBy
      : null
  try {
    const restored = await getStore().restoreAttendance({
      eventId,
      data: checked.data,
      displayName: displayNameFor(owned.event.formSchema, checked.data),
      identityValue: owned.event.identityField
        ? checked.data[owned.event.identityField] ?? null
        : null,
      method: parsed.method === 'manual' ? 'manual' : 'qr',
      inputBy,
      deviceId: typeof parsed.deviceId === 'string' ? parsed.deviceId : null,
      checkedInAt: Number.isNaN(checkedInAt.getTime())
        ? new Date().toISOString()
        : checkedInAt.toISOString(),
      flagged: parsed.flagged === true,
      status: parsed.status === 'waitlist' ? 'waitlist' : 'present',
      sessionId: typeof parsed.sessionId === 'string' ? parsed.sessionId : null,
      clientUuid: typeof parsed.clientUuid === 'string' ? parsed.clientUuid : null,
      identityKey: identityKeyFor(
        owned.event,
        typeof parsed.sessionId === 'string' ? parsed.sessionId : null,
        owned.event.identityField
          ? checked.data[owned.event.identityField] ?? null
          : null,
      ),
    })
    await safeAudit({
      eventId,
      attendanceId: restored.id,
      actorId: owned.user.id,
      action: 'restored',
      detail: restored.displayName,
    })
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      return {
        error:
          'Baris ini tidak bisa dipulihkan: identitas atau kunci kirimnya sudah dipakai baris lain.',
      }
    }
    return { error: 'Gagal mengembalikan baris. Coba lagi.' }
  }
  revalidatePath(`/events/${eventId}`)
  return {}
}

export async function updateAttendanceAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const attendanceId = String(formData.get('attendanceId') ?? '')
  const eventId = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(eventId)
  if (!owned || !attendanceId) return { error: 'Data tidak ditemukan.' }
  const existing = await getStore().getAttendance(attendanceId)
  if (!existing || existing.eventId !== eventId) return { error: 'Baris tidak ada di event ini.' }
  const { event } = owned

  const checked = validateAnswers(
    event.formSchema,
    readAnswers(event.formSchema, formData, 'e_'),
  )
  if (!checked.ok) return { error: checked.error }

  const displayName = displayNameFor(event.formSchema, checked.data)
  const identityValue = event.identityField ? checked.data[event.identityField] ?? null : null

  try {
    await getStore().updateAttendance(attendanceId, {
      data: checked.data,
      displayName,
      identityValue,
      identityKey: identityKeyFor(event, existing.sessionId ?? null, identityValue),
    })
    await safeAudit({
      eventId,
      attendanceId,
      actorId: owned.user.id,
      action: 'updated',
      detail: `${existing.displayName} -> ${displayName}`,
    })
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      return { error: `Identitas itu sudah dipakai baris lain di event ini.` }
    }
    return { error: 'Gagal memperbarui. Coba lagi.' }
  }

  revalidatePath(`/events/${eventId}`)
  return { success: `Data ${displayName} diperbarui.` }
}

export async function promoteWaitlistAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const attendanceId = String(formData.get('attendanceId') ?? '')
  const eventId = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(eventId)
  if (!owned || !attendanceId) return { error: 'Data tidak ditemukan.' }
  const existing = await getStore().getAttendance(attendanceId)
  if (!existing || existing.eventId !== eventId) return { error: 'Baris tidak ada di event ini.' }
  if (existing.status !== 'waitlist') return { error: 'Baris ini bukan daftar tunggu.' }
  const event = owned.event
  if (event.capacity != null) {
    const present = await getStore().countAttendances(event.id, {
      sessionId: existing.sessionId ?? undefined,
    })
    if (present >= event.capacity) {
      return { error: 'Kuota sesi ini masih penuh. Naikkan kapasitas atau kosongkan kursi dulu.' }
    }
  }
  await getStore().updateAttendance(attendanceId, { status: 'present' })
  await safeAudit({
    eventId,
    attendanceId,
    actorId: owned.user.id,
    action: 'promoted',
    detail: existing.displayName,
  })
  revalidatePath(`/events/${eventId}`)
  return { success: `${existing.displayName} dipindahkan ke daftar hadir.` }
}

export async function setAttendanceFlaggedAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const attendanceId = String(formData.get('attendanceId') ?? '')
  const eventId = String(formData.get('eventId') ?? '')
  const flagged = formData.get('flagged') === '1'
  const owned = await loadOwnedEvent(eventId)
  if (!owned || !attendanceId) return { error: 'Data tidak ditemukan.' }
  const existing = await getStore().getAttendance(attendanceId)
  if (!existing || existing.eventId !== eventId) return { error: 'Baris tidak ada di event ini.' }
  await getStore().updateAttendance(attendanceId, { flagged })
  await safeAudit({
    eventId,
    attendanceId,
    actorId: owned.user.id,
    action: flagged ? 'flagged' : 'unflagged',
    detail: existing.displayName,
  })
  revalidatePath(`/events/${eventId}`)
  return { success: flagged ? 'Baris ditandai untuk dicek.' : 'Baris ditandai aman.' }
}

export async function bulkAttendanceAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const eventId = String(formData.get('eventId') ?? '')
  const mode = formData.get('mode') === 'unflag' ? 'unflag' : 'delete'
  const ids = formData.getAll('attendanceId').map(String).filter(Boolean).slice(0, 200)
  const owned = await loadOwnedEvent(eventId)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  if (ids.length === 0) return { error: 'Belum ada baris dipilih.' }
  let done = 0
  for (const attendanceId of ids) {
    const existing = await getStore().getAttendance(attendanceId)
    if (!existing || existing.eventId !== eventId) continue
    if (mode === 'delete') {
      await getStore().deleteAttendance(attendanceId)
    } else {
      await getStore().updateAttendance(attendanceId, { flagged: false })
    }
    await safeAudit({
      eventId,
      attendanceId,
      actorId: owned.user.id,
      action: mode === 'delete' ? 'deleted' : 'unflagged',
      detail: existing.displayName,
    })
    done += 1
  }
  revalidatePath(`/events/${eventId}`)
  return {
    success:
      mode === 'delete'
        ? `${done} baris dihapus.`
        : `${done} baris ditandai aman.`,
  }
}

export interface SimpleFormState {
  error?: string
  success?: string
}

export async function createSessionAction(
  _prev: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const eventId = String(formData.get('eventId') ?? '')
  const owned = await loadStrictOwnedEvent(eventId)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  const name = String(formData.get('name') ?? '').trim().slice(0, 80)
  const openLocal = String(formData.get('openAt') ?? '')
  const closeLocal = String(formData.get('closeAt') ?? '')
  if (!name) return { error: 'Nama sesi wajib diisi.' }
  if (!isValidLocalDateTime(openLocal) || !isValidLocalDateTime(closeLocal) || openLocal >= closeLocal) {
    return { error: 'Jam sesi tidak valid. Jam tutup harus setelah jam buka.' }
  }
  await getStore().createSession({
    eventId,
    name,
    openAt: fromWibInputValue(openLocal),
    closeAt: fromWibInputValue(closeLocal),
  })
  revalidatePath(`/events/${eventId}`)
  return { success: `Sesi ${name} dibuat.` }
}

export async function deleteSessionAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get('eventId') ?? '')
  const sessionId = String(formData.get('sessionId') ?? '')
  const owned = await loadStrictOwnedEvent(eventId)
  if (!owned || !sessionId) return
  await getStore().deleteSession(sessionId)
  revalidatePath(`/events/${eventId}`)
}

export async function updateEventSettingsAction(
  _prev: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const eventId = String(formData.get('eventId') ?? '')
  const owned = await loadStrictOwnedEvent(eventId)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  const capacityRaw = String(formData.get('capacity') ?? '').trim()
  const capacity = capacityRaw ? Number(capacityRaw) : null
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)) {
    return { error: 'Kapasitas harus bilangan bulat 1 sampai 100000, atau kosongkan.' }
  }
  const lateRaw = String(formData.get('lateAfter') ?? '').trim()
  if (lateRaw && !isValidLocalDateTime(lateRaw)) {
    return { error: 'Waktu terlambat tidak valid.' }
  }
  await getStore().updateEvent(eventId, {
    capacity,
    waitlistEnabled: formData.get('waitlistEnabled') === '1',
    lateAfter: lateRaw ? fromWibInputValue(lateRaw) : null,
    identityScope: formData.get('identityScope') === 'session' ? 'session' : 'event',
  })
  revalidatePath(`/events/${eventId}`)
  revalidatePath('/dashboard')
  return { success: 'Pengaturan event diperbarui.' }
}

export async function addEventMemberAction(
  _prev: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const eventId = String(formData.get('eventId') ?? '')
  const username = String(formData.get('username') ?? '').trim().toLowerCase()
  const owned = await loadStrictOwnedEvent(eventId)
  if (!owned) return { error: 'Hanya pemilik atau admin yang bisa menambah anggota.' }
  const target = await getStore().findUserByUsername(username)
  if (!target) return { error: `Pengguna ${username} tidak ditemukan.` }
  if (target.id === owned.event.createdBy) return { error: 'Pemilik event sudah punya akses penuh.' }
  await getStore().addEventMember(eventId, target.id)
  revalidatePath(`/events/${eventId}`)
  return { success: `${target.username} ditambahkan sebagai panitia event.` }
}

export async function removeEventMemberAction(formData: FormData): Promise<void> {
  const eventId = String(formData.get('eventId') ?? '')
  const userId = String(formData.get('userId') ?? '')
  const owned = await loadStrictOwnedEvent(eventId)
  if (!owned || !userId) return
  await getStore().removeEventMember(eventId, userId)
  revalidatePath(`/events/${eventId}`)
}

export async function createTemplateAction(
  _prev: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requireUser()
  const name = String(formData.get('name') ?? '').trim().slice(0, 80)
  if (!name) return { error: 'Nama template wajib diisi.' }
  let parsed: unknown
  try {
    parsed = JSON.parse(String(formData.get('formSchema') ?? '[]'))
  } catch {
    return { error: 'Isi form tidak valid.' }
  }
  if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > 12) {
    return { error: 'Form harus berisi 1 sampai 12 field.' }
  }
  const fields = []
  for (const field of parsed) {
    const result = formFieldSchema.safeParse(field)
    if (!result.success) return { error: 'Ada field template yang tidak valid.' }
    fields.push(result.data)
  }
  const identityRaw = String(formData.get('identityField') ?? '')
  await getStore().createTemplate({
    ownerId: user.id,
    name,
    formSchema: fields,
    identityField: fields.some((f) => f.key === identityRaw) ? identityRaw : null,
  })
  revalidatePath('/events', 'layout')
  return { success: `Template ${name} disimpan.` }
}

export async function deleteTemplateAction(formData: FormData): Promise<void> {
  const user = await requireUser()
  const id = String(formData.get('id') ?? '')
  if (!id) return
  const templates = await getStore().listTemplates(user.id)
  if (!templates.some((t) => t.id === id)) return
  await getStore().deleteTemplate(id)
  revalidatePath('/events', 'layout')
}
