import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { DuplicateIdentityError, isUniqueViolation, toDatabaseError } from './errors'
import { toEventPatch, toEventRow, toUserRow } from './supabase-mapping'
import {
  Attendance,
  AttendancePatch,
  AuditEntry,
  CountOptions,
  EventMember,
  EventPatch,
  EventRecord,
  EventSession,
  EventTemplate,
  FormField,
  InviteRecord,
  ListOptions,
  NewAttendance,
  NewAudit,
  NewEvent,
  NewInvite,
  NewSession,
  NewTemplate,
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
    sessionVersion: Number(row.session_version ?? 0),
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
    capacity: row.capacity === null || row.capacity === undefined ? null : Number(row.capacity),
    waitlistEnabled: Boolean(row.waitlist_enabled),
    lateAfter: row.late_after ? String(row.late_after) : null,
    identityScope: row.identity_scope === 'session' ? 'session' : 'event',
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
    status: row.status === 'waitlist' ? 'waitlist' : 'present',
    sessionId: row.session_id ? String(row.session_id) : null,
    clientUuid: row.client_uuid ? String(row.client_uuid) : null,
    identityKey: row.identity_key ? String(row.identity_key) : null,
  }
}

function mapSession(row: Row): EventSession {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    name: String(row.name),
    openAt: String(row.open_at),
    closeAt: String(row.close_at),
    createdAt: String(row.created_at),
  }
}

function mapMember(row: Row): EventMember {
  return {
    eventId: String(row.event_id),
    userId: String(row.user_id),
    createdAt: String(row.created_at),
  }
}

function mapAudit(row: Row): AuditEntry {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    attendanceId: String(row.attendance_id),
    actorId: row.actor_id ? String(row.actor_id) : null,
    action: String(row.action),
    detail: String(row.detail),
    createdAt: String(row.created_at),
  }
}

function mapTemplate(row: Row): EventTemplate {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name),
    formSchema: row.form_schema as FormField[],
    identityField: row.identity_field ? String(row.identity_field) : null,
    createdAt: String(row.created_at),
  }
}

function mapInvite(row: Row): InviteRecord {
  return {
    id: String(row.id),
    tokenHash: String(row.token_hash),
    createdBy: String(row.created_by),
    expiresAt: String(row.expires_at),
    usedAt: row.used_at ? String(row.used_at) : null,
    createdAt: String(row.created_at),
  }
}

function fail(error: { message: string; code?: string } | null): never {
  throw toDatabaseError(error)
}

function isMissingSchema(error: { message: string; code?: string } | null): boolean {
  if (!error) return false
  const code = String(error.code ?? '')
  return (
    ['42703', '42P01', 'PGRST204', 'PGRST205'].includes(code) ||
    /column|does not exist|schema cache/i.test(error.message)
  )
}

class SupabaseStore implements Store {
  constructor(private readonly client: SupabaseClient) {}

  async createUser(input: NewUser): Promise<User> {
    const row = toUserRow(input)
    let result = await this.client.from('users').insert(row).select().single()
    if (result.error && isMissingSchema(result.error)) {
      const legacyRow = { ...row }
      delete legacyRow.session_version
      result = await this.client.from('users').insert(legacyRow).select().single()
    }
    if (result.error) fail(result.error)
    return mapUser(result.data)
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
    const row = toEventRow(input)
    let result = await this.client.from('events').insert(row).select().single()
    if (result.error && isMissingSchema(result.error)) {
      const legacyRow = { ...row }
      delete legacyRow.capacity
      delete legacyRow.waitlist_enabled
      delete legacyRow.late_after
      delete legacyRow.identity_scope
      result = await this.client.from('events').insert(legacyRow).select().single()
    }
    if (result.error) fail(result.error)
    return mapEvent(result.data)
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
    const row = toEventPatch(patch)
    let result = await this.client.from('events').update(row).eq('id', id).select().maybeSingle()
    if (result.error && isMissingSchema(result.error)) {
      const legacyPatch = { ...row }
      delete legacyPatch.identity_scope
      delete legacyPatch.capacity
      delete legacyPatch.waitlist_enabled
      delete legacyPatch.late_after
      result = await this.client.from('events').update(legacyPatch).eq('id', id).select().maybeSingle()
    }
    if (result.error) fail(result.error)
    return result.data ? mapEvent(result.data) : null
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

    const insertRow = {
      event_id: input.eventId,
      data: input.data,
      display_name: input.displayName,
      identity_value: input.identityValue,
      method: input.method,
      input_by: input.inputBy ?? null,
      device_id: input.deviceId ?? null,
      flagged,
      status: input.status ?? 'present',
      session_id: input.sessionId ?? null,
      client_uuid: input.clientUuid ?? null,
      identity_key: input.identityKey !== undefined ? input.identityKey : input.identityValue,
    }
    let insertResult = await this.client.from('attendances').insert(insertRow).select().single()
    if (insertResult.error && isMissingSchema(insertResult.error)) {
      // Pre-migration database: retry with the legacy column set so
      // check-in keeps working until migration 0003 is applied.
      const legacyRow: Record<string, unknown> = { ...insertRow }
      delete legacyRow.status
      delete legacyRow.session_id
      delete legacyRow.client_uuid
      delete legacyRow.identity_key
      insertResult = await this.client.from('attendances').insert(legacyRow).select().single()
    }
    const { data, error } = insertResult
    if (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      fail(error)
    }
    return mapAttendance(data)
  }

  async listAttendances(eventId: string, options: ListOptions = {}): Promise<Attendance[]> {
    const limit = options.limit ?? 50
    const term = options.search?.trim().toLowerCase() ?? ''
    // PostgREST caps every response at 1000 rows regardless of .limit(),
    // so larger windows must page through with .range().
    const fetchWindow = async (target: number, legacy = false): Promise<Attendance[]> => {
      const collected: Attendance[] = []
      const offset = options.offset ?? 0
      for (let page = 0; collected.length < target; page += 1) {
        const from = offset + page * 1000
        let query = this.client
          .from('attendances')
          .select('*')
          .eq('event_id', eventId)
          .order('checked_in_at', { ascending: false })
          .order('id', { ascending: true })
          .range(from, Math.min(from + 999, offset + target - 1))
        if (options.before) query = query.lt('checked_in_at', options.before)
        if (options.method) query = query.eq('method', options.method)
        if (options.flagged !== undefined) query = query.eq('flagged', options.flagged)
        if (!legacy && options.sessionId) query = query.eq('session_id', options.sessionId)
        if (!legacy && options.status) query = query.eq('status', options.status)
        const { data, error } = await query
        if (error) {
          if (isMissingSchema(error) && !legacy) return fetchWindow(target, true)
          fail(error)
        }
        const rows = (data ?? []).map(mapAttendance)
        collected.push(...rows)
        if (rows.length < Math.min(1000, offset + target - from)) break
      }
      return collected
    }
    if (term) {
      // Search also covers free-form answer data, which PostgREST cannot
      // match portably on a jsonb column. Fetch a bounded candidate window
      // newest-first, then filter in JS to match the SQLite store exactly.
      const candidateLimit = Math.min(20000, Math.max(limit * 10, 2000))
      const candidates = await fetchWindow(candidateLimit)
      return candidates
        .filter(
          (row) =>
            row.displayName.toLowerCase().includes(term) ||
            (row.identityValue?.toLowerCase().includes(term) ?? false) ||
            Object.values(row.data).some((value) => value.toLowerCase().includes(term)),
        )
        .slice(0, limit)
    }
    return fetchWindow(limit)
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

  async getAttendanceByIdentity(
    eventId: string,
    identityValue: string,
    sessionId?: string,
  ): Promise<Attendance | null> {
    let query = this.client
      .from('attendances')
      .select('*')
      .eq('event_id', eventId)
      .eq('identity_value', identityValue)
    if (sessionId) query = query.eq('session_id', sessionId)
    const { data, error } = await query
      .order('status', { ascending: true })
      .order('checked_in_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) fail(error)
    return data ? mapAttendance(data) : null
  }

  async getAttendanceByClientUuid(eventId: string, clientUuid: string): Promise<Attendance | null> {
    const { data, error } = await this.client
      .from('attendances')
      .select('*')
      .eq('event_id', eventId)
      .eq('client_uuid', clientUuid)
      .limit(1)
      .maybeSingle()
    if (error) fail(error)
    return data ? mapAttendance(data) : null
  }

  async countAttendancesByEvent(eventIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {}
    for (let start = 0; start < eventIds.length; start += 10) {
      const chunk = eventIds.slice(start, start + 10)
      const entries = await Promise.all(
        chunk.map(async (eventId) => {
          let result = await this.client
            .from('attendances')
            .select('id', { count: 'exact', head: true })
            .eq('event_id', eventId)
            .eq('status', 'present')
          if (result.error && isMissingSchema(result.error)) {
            result = await this.client
              .from('attendances')
              .select('id', { count: 'exact', head: true })
              .eq('event_id', eventId)
          }
          if (result.error) fail(result.error)
          return [eventId, result.count ?? 0] as const
        }),
      )
      for (const [eventId, count] of entries) counts[eventId] = count
    }
    return counts
  }

  async countFlaggedAttendances(eventId: string): Promise<number> {
    let result = await this.client
      .from('attendances')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('flagged', true)
      .eq('status', 'present')
    if (result.error && isMissingSchema(result.error)) {
      result = await this.client
        .from('attendances')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .eq('flagged', true)
    }
    if (result.error) fail(result.error)
    return result.count ?? 0
  }

  async countAttendancesAfter(eventId: string, iso: string): Promise<number> {
    const { count, error } = await this.client
      .from('attendances')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('status', 'present')
      .gt('checked_in_at', iso)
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
    const insertRow = {
      event_id: input.eventId,
      data: input.data,
      display_name: input.displayName,
      identity_value: input.identityValue,
      checked_in_at: input.checkedInAt,
      method: input.method,
      input_by: input.inputBy ?? null,
      device_id: input.deviceId ?? null,
      flagged: input.flagged ?? false,
      status: input.status ?? 'present',
      session_id: input.sessionId ?? null,
      client_uuid: input.clientUuid ?? null,
      identity_key: input.identityKey !== undefined ? input.identityKey : input.identityValue,
    }
    let insertResult = await this.client.from('attendances').insert(insertRow).select().single()
    if (insertResult.error && isMissingSchema(insertResult.error)) {
      const legacyRow: Record<string, unknown> = { ...insertRow }
      delete legacyRow.status
      delete legacyRow.session_id
      delete legacyRow.client_uuid
      delete legacyRow.identity_key
      insertResult = await this.client.from('attendances').insert(legacyRow).select().single()
    }
    const { data, error } = insertResult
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
    const row: Record<string, unknown> = {}
    if (patch.data !== undefined) row.data = patch.data
    if (patch.displayName !== undefined) row.display_name = patch.displayName
    if (patch.identityValue !== undefined) row.identity_value = patch.identityValue
    if (patch.identityKey !== undefined) row.identity_key = patch.identityKey
    else if (patch.identityValue !== undefined) row.identity_key = patch.identityValue
    if (patch.flagged !== undefined) row.flagged = patch.flagged
    if (patch.status !== undefined) row.status = patch.status
    if (patch.sessionId !== undefined) row.session_id = patch.sessionId
    if (Object.keys(row).length === 0) return this.getAttendance(id)
    let result = await this.client
      .from('attendances')
      .update(row)
      .eq('id', id)
      .select()
      .maybeSingle()
    if (result.error && isMissingSchema(result.error)) {
      const legacyRow = { ...row }
      delete legacyRow.identity_key
      result = await this.client
        .from('attendances')
        .update(legacyRow)
        .eq('id', id)
        .select()
        .maybeSingle()
    }
    if (result.error) {
      if (isUniqueViolation(result.error)) throw new DuplicateIdentityError()
      fail(result.error)
    }
    return result.data ? mapAttendance(result.data) : null
  }

  async countAttendances(eventId: string, options?: CountOptions): Promise<number> {
    const buildQuery = (legacy: boolean) => {
      let query = this.client
        .from('attendances')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)
      if (!legacy) {
        query = query.eq('status', options?.status ?? 'present')
        if (options?.sessionId) query = query.eq('session_id', options.sessionId)
      }
      return query
    }
    let result = await buildQuery(false)
    if (result.error && isMissingSchema(result.error)) {
      result = await buildQuery(true)
    }
    if (result.error) fail(result.error)
    return result.count ?? 0
  }

  async listSessions(eventId: string): Promise<EventSession[]> {
    const { data, error } = await this.client
      .from('event_sessions')
      .select('*')
      .eq('event_id', eventId)
      .order('open_at', { ascending: true })
    if (error) {
      if (isMissingSchema(error)) return []
      fail(error)
    }
    return (data ?? []).map(mapSession)
  }

  async createSession(input: NewSession): Promise<EventSession> {
    const { data, error } = await this.client
      .from('event_sessions')
      .insert({
        event_id: input.eventId,
        name: input.name,
        open_at: input.openAt,
        close_at: input.closeAt,
      })
      .select()
      .single()
    if (error) fail(error)
    return mapSession(data)
  }

  async deleteSession(id: string): Promise<void> {
    const { error } = await this.client.from('event_sessions').delete().eq('id', id)
    if (error) fail(error)
  }

  async listEventMembers(eventId: string): Promise<EventMember[]> {
    const { data, error } = await this.client
      .from('event_members')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: true })
    if (error) {
      if (isMissingSchema(error)) return []
      fail(error)
    }
    return (data ?? []).map(mapMember)
  }

  async addEventMember(eventId: string, userId: string): Promise<void> {
    const { error } = await this.client
      .from('event_members')
      .upsert({ event_id: eventId, user_id: userId }, { onConflict: 'event_id,user_id', ignoreDuplicates: true })
    if (error) fail(error)
  }

  async removeEventMember(eventId: string, userId: string): Promise<void> {
    const { error } = await this.client
      .from('event_members')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', userId)
    if (error) fail(error)
  }

  async listAccessibleEvents(userId: string): Promise<EventRecord[]> {
    const { data: owned, error: ownedError } = await this.client
      .from('events')
      .select('*')
      .eq('created_by', userId)
    if (ownedError) fail(ownedError)
    const { data: memberships, error: memberError } = await this.client
      .from('event_members')
      .select('event_id')
      .eq('user_id', userId)
    if (memberError) {
      if (!isMissingSchema(memberError)) fail(memberError)
    }
    const ids = (memberships ?? []).map((row) => String(row.event_id))
    let shared: Row[] = []
    if (ids.length > 0) {
      const { data, error } = await this.client.from('events').select('*').in('id', ids)
      if (error) fail(error)
      shared = data ?? []
    }
    const byId = new Map<string, Row>()
    for (const row of [...(owned ?? []), ...shared]) byId.set(String(row.id), row)
    return [...byId.values()]
      .map(mapEvent)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async recordAudit(entry: NewAudit): Promise<void> {
    const { error } = await this.client.from('attendance_audit').insert({
      event_id: entry.eventId,
      attendance_id: entry.attendanceId,
      actor_id: entry.actorId,
      action: entry.action,
      detail: entry.detail,
    })
    if (error && !isMissingSchema(error)) fail(error)
  }

  async listAudit(attendanceId: string): Promise<AuditEntry[]> {
    const { data, error } = await this.client
      .from('attendance_audit')
      .select('*')
      .eq('attendance_id', attendanceId)
      .order('created_at', { ascending: false })
    if (error) {
      if (isMissingSchema(error)) return []
      fail(error)
    }
    return (data ?? []).map(mapAudit)
  }

  async listAuditForAttendances(attendanceIds: string[]): Promise<AuditEntry[]> {
    if (attendanceIds.length === 0) return []
    const collected: AuditEntry[] = []
    for (let start = 0; start < attendanceIds.length; start += 100) {
      const chunk = attendanceIds.slice(start, start + 100)
      const { data, error } = await this.client
        .from('attendance_audit')
        .select('*')
        .in('attendance_id', chunk)
        .order('created_at', { ascending: false })
      if (error) {
        if (isMissingSchema(error)) return []
        fail(error)
      }
      collected.push(...(data ?? []).map(mapAudit))
    }
    return collected.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async createTemplate(input: NewTemplate): Promise<EventTemplate> {
    const { data, error } = await this.client
      .from('event_templates')
      .insert({
        owner_id: input.ownerId,
        name: input.name,
        form_schema: input.formSchema,
        identity_field: input.identityField,
      })
      .select()
      .single()
    if (error) fail(error)
    return mapTemplate(data)
  }

  async listTemplates(ownerId: string): Promise<EventTemplate[]> {
    const { data, error } = await this.client
      .from('event_templates')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
    if (error) {
      if (isMissingSchema(error)) return []
      fail(error)
    }
    return (data ?? []).map(mapTemplate)
  }

  async deleteTemplate(id: string): Promise<void> {
    const { error } = await this.client.from('event_templates').delete().eq('id', id)
    if (error) fail(error)
  }

  async createInvite(input: NewInvite): Promise<InviteRecord> {
    const { data, error } = await this.client
      .from('invite_tokens')
      .insert({
        token_hash: input.tokenHash,
        created_by: input.createdBy,
        expires_at: input.expiresAt,
      })
      .select()
      .single()
    if (error) fail(error)
    return mapInvite(data)
  }

  async getInviteByHash(tokenHash: string): Promise<InviteRecord | null> {
    const { data, error } = await this.client
      .from('invite_tokens')
      .select('*')
      .eq('token_hash', tokenHash)
      .maybeSingle()
    if (error) {
      if (isMissingSchema(error)) return null
      fail(error)
    }
    return data ? mapInvite(data) : null
  }

  async markInviteUsed(id: string): Promise<boolean> {
    const { data, error } = await this.client
      .from('invite_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('id', id)
      .is('used_at', null)
      .select('id')
    if (error) fail(error)
    return (data ?? []).length > 0
  }

  async bumpSessionVersion(userId: string): Promise<void> {
    const user = await this.findUserById(userId)
    const next = (user?.sessionVersion ?? 0) + 1
    const { error } = await this.client
      .from('users')
      .update({ session_version: next })
      .eq('id', userId)
    if (error && !isMissingSchema(error)) fail(error)
  }
}

export function createSupabaseStore(url: string, serviceRoleKey: string): Store {
  const client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return new SupabaseStore(client)
}
