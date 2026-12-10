import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { DuplicateIdentityError, isUniqueViolation, toDatabaseError } from './errors'
import { toEventPatch, toEventRow, toUserRow } from './supabase-mapping'
import {
  Attendance,
  AttendancePatch,
  EventPatch,
  EventRecord,
  FormField,
  ListOptions,
  NewAttendance,
  NewEvent,
  NewUser,
  RestoreAttendance,
  Role,
  Store,
  User,
} from './types'

type Row = Record<string, unknown>

function mapUser(row: Row): User {
  return {
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    passwordHash: String(row.password_hash),
    role: row.role === 'admin' ? 'admin' : 'panitia',
    createdAt: String(row.created_at),
  }
}

function mapEvent(row: Row): EventRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    location: String(row.location),
    eventDate: String(row.event_date),
    openAt: String(row.open_at),
    closeAt: String(row.close_at),
    qrMode: row.qr_mode === 'dynamic' ? 'dynamic' : 'static',
    qrSecret: String(row.qr_secret),
    status: row.status === 'open' ? 'open' : row.status === 'closed' ? 'closed' : 'draft',
    formSchema: row.form_schema as FormField[],
    identityField: row.identity_field ? String(row.identity_field) : null,
    createdBy: String(row.created_by),
    createdAt: String(row.created_at),
  }
}

function mapAttendance(row: Row): Attendance {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    data: row.data as Record<string, string>,
    displayName: String(row.display_name),
    identityValue: row.identity_value ? String(row.identity_value) : null,
    checkedInAt: String(row.checked_in_at),
    method: row.method === 'manual' ? 'manual' : 'qr',
    inputBy: row.input_by ? String(row.input_by) : null,
    deviceId: row.device_id ? String(row.device_id) : null,
    flagged: Boolean(row.flagged),
  }
}

function fail(error: { message: string; code?: string } | null): never {
  throw toDatabaseError(error)
}

class SupabaseStore implements Store {
  constructor(private readonly client: SupabaseClient) {}

  async createUser(input: NewUser): Promise<User> {
    const { data, error } = await this.client.from('users').insert(toUserRow(input)).select().single()
    if (error) fail(error)
    return mapUser(data)
  }

  async findUserByUsername(username: string): Promise<User | null> {
    const { data, error } = await this.client
      .from('users')
      .select('*')
      .eq('username', username)
      .maybeSingle()
    if (error) fail(error)
    return data ? mapUser(data) : null
  }

  async findUserById(id: string): Promise<User | null> {
    const { data, error } = await this.client.from('users').select('*').eq('id', id).maybeSingle()
    if (error) fail(error)
    return data ? mapUser(data) : null
  }

  async listUsers(): Promise<User[]> {
    const { data, error } = await this.client.from('users').select('*').order('created_at')
    if (error) fail(error)
    return (data ?? []).map(mapUser)
  }

  async updateUserPassword(id: string, passwordHash: string): Promise<void> {
    const { error } = await this.client
      .from('users')
      .update({ password_hash: passwordHash })
      .eq('id', id)
    if (error) fail(error)
  }

  async deleteUser(id: string): Promise<void> {
    const { error } = await this.client.from('users').delete().eq('id', id)
    if (error) fail(error)
  }

  async countUsers(): Promise<number> {
    const { count, error } = await this.client
      .from('users')
      .select('id', { count: 'exact', head: true })
    if (error) fail(error)
    return count ?? 0
  }

  async createEvent(input: NewEvent): Promise<EventRecord> {
    const { data, error } = await this.client.from('events').insert(toEventRow(input)).select().single()
    if (error) fail(error)
    return mapEvent(data)
  }

  async getEvent(id: string): Promise<EventRecord | null> {
    const { data, error } = await this.client.from('events').select('*').eq('id', id).maybeSingle()
    if (error) fail(error)
    return data ? mapEvent(data) : null
  }

  async listEvents(ownerId: string | null): Promise<EventRecord[]> {
    let query = this.client.from('events').select('*').order('created_at', { ascending: false })
    if (ownerId) query = query.eq('created_by', ownerId)
    const { data, error } = await query
    if (error) fail(error)
    return (data ?? []).map(mapEvent)
  }

  async updateEvent(id: string, patch: EventPatch): Promise<EventRecord | null> {
    const { data, error } = await this.client
      .from('events')
      .update(toEventPatch(patch))
      .eq('id', id)
      .select()
      .maybeSingle()
    if (error) fail(error)
    return data ? mapEvent(data) : null
  }

  async deleteEvent(id: string): Promise<void> {
    const { error } = await this.client.from('events').delete().eq('id', id)
    if (error) fail(error)
  }

  async createAttendance(input: NewAttendance): Promise<Attendance> {
    let flagged = false
    if (input.deviceId) {
      const { data: previous, error: readError } = await this.client
        .from('attendances')
        .select('identity_value')
        .eq('event_id', input.eventId)
        .eq('device_id', input.deviceId)
      if (readError) fail(readError)
      const rows = previous ?? []
      const different = rows.some(
        (row) => row.identity_value && row.identity_value !== input.identityValue,
      )
      flagged = different || rows.length >= 3
    }

    const { data, error } = await this.client
      .from('attendances')
      .insert({
        event_id: input.eventId,
        data: input.data,
        display_name: input.displayName,
        identity_value: input.identityValue,
        method: input.method,
        input_by: input.inputBy ?? null,
        device_id: input.deviceId ?? null,
        flagged,
      })
      .select()
      .single()
    if (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      fail(error)
    }
    return mapAttendance(data)
  }

  async listAttendances(eventId: string, options: ListOptions = {}): Promise<Attendance[]> {
    const limit = options.limit ?? 50
    const term = options.search?.trim().toLowerCase() ?? ''
    let query = this.client
      .from('attendances')
      .select('*')
      .eq('event_id', eventId)
      .order('checked_in_at', { ascending: false })
    if (options.before) query = query.lt('checked_in_at', options.before)
    if (options.method) query = query.eq('method', options.method)
    if (term) {
      // Search also covers free-form answer data, which PostgREST cannot
      // match portably on a jsonb column. Fetch a bounded candidate window
      // newest-first, then filter in JS to match the SQLite store exactly.
      const candidateLimit = Math.min(20000, Math.max(limit * 10, limit))
      const { data, error } = await query.limit(candidateLimit)
      if (error) fail(error)
      return (data ?? [])
        .map(mapAttendance)
        .filter(
          (row) =>
            row.displayName.toLowerCase().includes(term) ||
            (row.identityValue?.toLowerCase().includes(term) ?? false) ||
            Object.values(row.data).some((value) => value.toLowerCase().includes(term)),
        )
        .slice(0, limit)
    }
    const { data, error } = await query.limit(limit)
    if (error) fail(error)
    return (data ?? []).map(mapAttendance)
  }

  async getAttendance(id: string): Promise<Attendance | null> {
    const { data, error } = await this.client
      .from('attendances')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) fail(error)
    return data ? mapAttendance(data) : null
  }

  async countAttendancesByEvent(eventIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {}
    for (const eventId of eventIds) counts[eventId] = 0
    for (let start = 0; start < eventIds.length; start += 50) {
      const chunk = eventIds.slice(start, start + 50)
      let from = 0
      for (;;) {
        const { data, error } = await this.client
          .from('attendances')
          .select('event_id')
          .in('event_id', chunk)
          .order('id', { ascending: true })
          .range(from, from + 999)
        if (error) fail(error)
        const rows = data ?? []
        for (const row of rows) {
          const key = String(row.event_id)
          counts[key] = (counts[key] ?? 0) + 1
        }
        if (rows.length < 1000) break
        from += 1000
      }
    }
    return counts
  }

  async countFlaggedAttendances(eventId: string): Promise<number> {
    const { count, error } = await this.client
      .from('attendances')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('flagged', true)
    if (error) fail(error)
    return count ?? 0
  }

  async clearAttendanceInputBy(userId: string): Promise<void> {
    const { error } = await this.client
      .from('attendances')
      .update({ input_by: null })
      .eq('input_by', userId)
    if (error) fail(error)
  }

  async deleteAttendance(id: string): Promise<Attendance | null> {
    const { data, error } = await this.client
      .from('attendances')
      .delete()
      .eq('id', id)
      .select()
      .maybeSingle()
    if (error) fail(error)
    return data ? mapAttendance(data) : null
  }

  async restoreAttendance(input: RestoreAttendance): Promise<Attendance> {
    const { data, error } = await this.client
      .from('attendances')
      .insert({
        event_id: input.eventId,
        data: input.data,
        display_name: input.displayName,
        identity_value: input.identityValue,
        checked_in_at: input.checkedInAt,
        method: input.method,
        input_by: input.inputBy ?? null,
        device_id: input.deviceId ?? null,
        flagged: input.flagged ?? false,
      })
      .select()
      .single()
    if (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      fail(error)
    }
    return mapAttendance(data)
  }

  async setUserRole(id: string, role: Role): Promise<void> {
    const { error } = await this.client.from('users').update({ role }).eq('id', id)
    if (error) fail(error)
  }

  async updateUserProfile(
    id: string,
    patch: { name: string; username: string },
  ): Promise<User | null> {
    const { data, error } = await this.client
      .from('users')
      .update({ name: patch.name, username: patch.username })
      .eq('id', id)
      .select()
      .maybeSingle()
    if (error) fail(error)
    return data ? mapUser(data) : null
  }

  async updateAttendance(id: string, patch: AttendancePatch): Promise<Attendance | null> {
    const { data, error } = await this.client
      .from('attendances')
      .update({
        data: patch.data,
        display_name: patch.displayName,
        identity_value: patch.identityValue,
      })
      .eq('id', id)
      .select()
      .maybeSingle()
    if (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      fail(error)
    }
    return data ? mapAttendance(data) : null
  }

  async countAttendances(eventId: string): Promise<number> {
    const { count, error } = await this.client
      .from('attendances')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
    if (error) fail(error)
    return count ?? 0
  }
}

export function createSupabaseStore(url: string, serviceRoleKey: string): Store {
  const client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return new SupabaseStore(client)
}
