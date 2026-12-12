import type { EventPatch, NewEvent, NewUser } from './types'

export type Row = Record<string, unknown>

export function toUserRow(input: NewUser): Row {
  return {
    name: input.name,
    username: input.username,
    password_hash: input.passwordHash,
    role: input.role,
    session_version: 0,
  }
}

export function toEventRow(input: NewEvent): Row {
  return {
    title: input.title,
    description: input.description,
    location: input.location,
    event_date: input.eventDate,
    open_at: input.openAt,
    close_at: input.closeAt,
    qr_mode: input.qrMode,
    qr_secret: input.qrSecret,
    status: input.status,
    form_schema: input.formSchema,
    identity_field: input.identityField,
    created_by: input.createdBy,
    capacity: input.capacity ?? null,
    waitlist_enabled: input.waitlistEnabled ?? false,
    late_after: input.lateAfter ?? null,
    identity_scope: input.identityScope ?? 'event',
  }
}

const EVENT_COLUMNS: Record<string, string> = {
  title: 'title',
  description: 'description',
  location: 'location',
  eventDate: 'event_date',
  openAt: 'open_at',
  closeAt: 'close_at',
  qrMode: 'qr_mode',
  status: 'status',
  formSchema: 'form_schema',
  identityField: 'identity_field',
  capacity: 'capacity',
  waitlistEnabled: 'waitlist_enabled',
  lateAfter: 'late_after',
  identityScope: 'identity_scope',
}

export function toEventPatch(patch: EventPatch): Row {
  const row: Row = {}
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) row[EVENT_COLUMNS[key] ?? key] = value
  }
  return row
}
