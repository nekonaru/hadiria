'use server'

import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { DuplicateIdentityError, type EventRecord } from '@/lib/db/types'
import { User } from '@/lib/db/types'
import { displayNameFor, eventInputSchema, validateAnswers } from '@/lib/events/schema'
import { fromWibInputValue } from '@/lib/format'

export interface EventFormState {
  error?: string
}

export interface ManualState {
  error?: string
  success?: string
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

  let formSchema: unknown
  try {
    formSchema = JSON.parse(String(formData.get('formSchema') ?? '[]'))
  } catch {
    return { error: 'Susunan form tidak valid. Coba muat ulang halaman.' }
  }

  const parsed = eventInputSchema.safeParse({
    title: String(formData.get('title') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
    location: String(formData.get('location') ?? '').trim(),
    eventDate: String(formData.get('eventDate') ?? ''),
    openAtLocal: String(formData.get('openAt') ?? ''),
    closeAtLocal: String(formData.get('closeAt') ?? ''),
    qrMode: String(formData.get('qrMode') ?? 'static'),
    identityField: formData.get('identityField') ? String(formData.get('identityField')) : null,
    formSchema,
  })

  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { error: `Isian belum valid: ${issue?.path.join('.')} ${issue?.message}`.trim() }
  }

  const input = parsed.data
  if (new Date(input.openAtLocal) >= new Date(input.closeAtLocal)) {
    return { error: 'Jam tutup harus setelah jam buka.' }
  }
  if (input.identityField && !input.formSchema.some((field) => field.key === input.identityField)) {
    return { error: 'Field identitas harus salah satu field di form.' }
  }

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

export async function manualAttendanceAction(
  _prev: ManualState,
  formData: FormData,
): Promise<ManualState> {
  const id = String(formData.get('eventId') ?? '')
  const owned = await loadOwnedEvent(id)
  if (!owned) return { error: 'Event tidak ditemukan.' }
  const { user, event } = owned

  const raw: Record<string, string> = {}
  for (const field of event.formSchema) {
    raw[field.key] = String(formData.get(`f_${field.key}`) ?? '')
  }
  const checked = validateAnswers(event.formSchema, raw)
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
