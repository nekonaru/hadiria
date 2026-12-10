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
  parseEventFormData,
  readAnswers,
  validateAnswers,
} from '@/lib/events/schema'
import { fromWibInputValue } from '@/lib/shared/format'
import { isProduction } from '@/lib/env'
import { parsePinnedCookie, PINNED_COOKIE } from '@/lib/shared/pinned'
import { findTemplate } from '@/lib/events/templates'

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
  if (event.createdBy !== user.id && user.role !== 'admin') return null
  return { user, event }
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
  const owned = await loadOwnedEvent(id)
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
  const events = await getStore().listEvents(user.role === 'admin' ? null : user.id)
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

  try {
    await getStore().createAttendance({
      eventId: event.id,
      data: checked.data,
      displayName,
      identityValue,
      method: 'manual',
      inputBy: user.id,
    })
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      return { error: `"${displayName}" sudah tercatat hadir di event ini.` }
    }
    return { error: 'Gagal menyimpan. Coba lagi.' }
  }

  revalidatePath(`/events/${event.id}`)
  return { success: `${displayName} ditandai hadir.` }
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
    await getStore().restoreAttendance({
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
    })
  } catch (error) {
    if (error instanceof DuplicateIdentityError) {
      return { error: 'Identitas itu sudah dipakai baris lain di event ini. Urungkan dibatalkan.' }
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
