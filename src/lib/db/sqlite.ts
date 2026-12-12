import crypto from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { getEnv } from '../env'
import { DuplicateIdentityError, isUniqueViolation, toDatabaseError } from './errors'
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

const SCHEMA = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'panitia',
  created_at TEXT NOT NULL,
  session_version INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL,
  open_at TEXT NOT NULL,
  close_at TEXT NOT NULL,
  qr_mode TEXT NOT NULL DEFAULT 'static',
  qr_secret TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  form_schema TEXT NOT NULL,
  identity_field TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  capacity INTEGER,
  waitlist_enabled INTEGER NOT NULL DEFAULT 0,
  late_after TEXT
);
CREATE TABLE IF NOT EXISTS attendances (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  data TEXT NOT NULL,
  display_name TEXT NOT NULL,
  identity_value TEXT,
  checked_in_at TEXT NOT NULL,
  method TEXT NOT NULL,
  input_by TEXT,
  device_id TEXT,
  flagged INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'present',
  session_id TEXT,
  client_uuid TEXT,
  identity_key TEXT
);
CREATE TABLE IF NOT EXISTS event_sessions (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  open_at TEXT NOT NULL,
  close_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS event_members (
  event_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (event_id, user_id)
);
CREATE TABLE IF NOT EXISTS attendance_audit (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  attendance_id TEXT NOT NULL,
  actor_id TEXT,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS event_templates (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  form_schema TEXT NOT NULL,
  identity_field TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS invite_tokens (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  created_by TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_attendances_event_time
  ON attendances(event_id, checked_in_at DESC);
CREATE INDEX IF NOT EXISTS ix_attendances_device
  ON attendances(event_id, device_id);
CREATE INDEX IF NOT EXISTS ix_audit_attendance
  ON attendance_audit(attendance_id, created_at DESC);
`

// Existing local databases predate the newer columns. Add them in place so
// no data is lost when upgrading.
function ensureColumns(connection: DatabaseSync): void {
  const additions: Array<[string, string, string]> = [
    ['users', 'session_version', 'INTEGER NOT NULL DEFAULT 0'],
    ['events', 'capacity', 'INTEGER'],
    ['events', 'waitlist_enabled', 'INTEGER NOT NULL DEFAULT 0'],
    ['events', 'late_after', 'TEXT'],
    ['events', 'identity_scope', "TEXT NOT NULL DEFAULT 'event'"],
    ['attendances', 'status', "TEXT NOT NULL DEFAULT 'present'"],
    ['attendances', 'session_id', 'TEXT'],
    ['attendances', 'client_uuid', 'TEXT'],
    ['attendances', 'identity_key', 'TEXT'],
  ]
  for (const [table, column, definition] of additions) {
    const rows = connection.prepare(`PRAGMA table_info(${table})`).all() as Array<Record<string, unknown>>
    if (!rows.some((row) => String(row.name) === column)) {
      connection.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
    }
  }
  connection.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS ux_attendances_event_client
     ON attendances(event_id, client_uuid) WHERE client_uuid IS NOT NULL;
     CREATE INDEX IF NOT EXISTS ix_attendances_session ON attendances(session_id);
     DROP INDEX IF EXISTS ux_attendances_event_identity;
     UPDATE attendances SET identity_key = identity_value
       WHERE identity_key IS NULL AND identity_value IS NOT NULL;
     CREATE UNIQUE INDEX IF NOT EXISTS ux_attendances_event_identity_key
       ON attendances(event_id, identity_key) WHERE identity_key IS NOT NULL;`,
  )
}

let db: DatabaseSync | null = null

function openDb(): DatabaseSync {
  if (db) return db
  const { DatabaseSync: Database } = process.getBuiltinModule(
    'node:sqlite',
  ) as typeof import('node:sqlite')
  const file = getEnv().DATABASE_FILE ?? join(process.cwd(), 'data', 'hadiria.db')
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  db = new Database(file)
  db.exec(SCHEMA)
  ensureColumns(db)
  return db
}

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
    formSchema: JSON.parse(String(row.form_schema)) as FormField[],
    identityField: row.identity_field ? String(row.identity_field) : null,
    createdBy: String(row.created_by),
    createdAt: String(row.created_at),
    capacity: row.capacity === null || row.capacity === undefined ? null : Number(row.capacity),
    waitlistEnabled: Number(row.waitlist_enabled ?? 0) === 1,
    lateAfter: row.late_after ? String(row.late_after) : null,
    identityScope: row.identity_scope === 'session' ? 'session' : 'event',
  }
}

function mapAttendance(row: Row): Attendance {
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    data: JSON.parse(String(row.data)) as Record<string, string>,
    displayName: String(row.display_name),
    identityValue: row.identity_value ? String(row.identity_value) : null,
    checkedInAt: String(row.checked_in_at),
    method: row.method === 'manual' ? 'manual' : 'qr',
    inputBy: row.input_by ? String(row.input_by) : null,
    deviceId: row.device_id ? String(row.device_id) : null,
    flagged: Number(row.flagged) === 1,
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
    formSchema: JSON.parse(String(row.form_schema)) as FormField[],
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

const EVENT_COLUMNS: Record<keyof EventPatch, string> = {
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

class SqliteStore implements Store {
  async createUser(input: NewUser): Promise<User> {
    const user: User = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      sessionVersion: 0,
    }
    openDb()
      .prepare(
        'INSERT INTO users (id, name, username, password_hash, role, created_at, session_version) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(user.id, user.name, user.username, user.passwordHash, user.role, user.createdAt, 0)
    return user
  }

  async findUserByUsername(username: string): Promise<User | null> {
    const row = openDb().prepare('SELECT * FROM users WHERE username = ?').get(username) as Row | undefined
    return row ? mapUser(row) : null
  }

  async findUserById(id: string): Promise<User | null> {
    const row = openDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as Row | undefined
    return row ? mapUser(row) : null
  }

  async listUsers(): Promise<User[]> {
    const rows = openDb().prepare('SELECT * FROM users ORDER BY created_at ASC').all() as Row[]
    return rows.map(mapUser)
  }

  async updateUserPassword(id: string, passwordHash: string): Promise<void> {
    openDb().prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id)
  }

  async deleteUser(id: string): Promise<void> {
    const connection = openDb()
    connection.prepare('DELETE FROM event_members WHERE user_id = ?').run(id)
    connection.prepare('DELETE FROM event_templates WHERE owner_id = ?').run(id)
    connection.prepare('DELETE FROM invite_tokens WHERE created_by = ?').run(id)
    connection.prepare('DELETE FROM users WHERE id = ?').run(id)
  }

  async countUsers(): Promise<number> {
    const row = openDb().prepare('SELECT COUNT(*) AS total FROM users').get() as Row
    return Number(row.total)
  }

  async createEvent(input: NewEvent): Promise<EventRecord> {
    const event: EventRecord = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }
    openDb()
      .prepare(
        `INSERT INTO events (id, title, description, location, event_date, open_at, close_at, qr_mode, qr_secret, status, form_schema, identity_field, created_by, created_at, capacity, waitlist_enabled, late_after, identity_scope)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.id,
        event.title,
        event.description,
        event.location,
        event.eventDate,
        event.openAt,
        event.closeAt,
        event.qrMode,
        event.qrSecret,
        event.status,
        JSON.stringify(event.formSchema),
        event.identityField,
        event.createdBy,
        event.createdAt,
        event.capacity ?? null,
        event.waitlistEnabled ? 1 : 0,
        event.lateAfter ?? null,
        event.identityScope ?? 'event',
      )
    return event
  }

  async getEvent(id: string): Promise<EventRecord | null> {
    const row = openDb().prepare('SELECT * FROM events WHERE id = ?').get(id) as Row | undefined
    return row ? mapEvent(row) : null
  }

  async listEvents(ownerId: string | null): Promise<EventRecord[]> {
    const statement = ownerId
      ? openDb().prepare('SELECT * FROM events WHERE created_by = ? ORDER BY created_at DESC')
      : openDb().prepare('SELECT * FROM events ORDER BY created_at DESC')
    const rows = (ownerId ? statement.all(ownerId) : statement.all()) as Row[]
    return rows.map(mapEvent)
  }

  async updateEvent(id: string, patch: EventPatch): Promise<EventRecord | null> {
    const entries = Object.entries(patch).filter(([, value]) => value !== undefined)
    if (entries.length > 0) {
      const sets = entries.map(([key]) => `${EVENT_COLUMNS[key as keyof EventPatch]} = ?`)
      const values = entries.map(([key, value]) => {
        if (key === 'formSchema') return JSON.stringify(value)
        if (key === 'waitlistEnabled') return value ? 1 : 0
        return value as string | number | null
      })
      openDb().prepare(`UPDATE events SET ${sets.join(', ')} WHERE id = ?`).run(...values, id)
    }
    return this.getEvent(id)
  }

  async deleteEvent(id: string): Promise<void> {
    const connection = openDb()
    connection.prepare('DELETE FROM attendance_audit WHERE event_id = ?').run(id)
    connection.prepare('DELETE FROM event_sessions WHERE event_id = ?').run(id)
    connection.prepare('DELETE FROM event_members WHERE event_id = ?').run(id)
    connection.prepare('UPDATE attendances SET session_id = NULL WHERE event_id = ?').run(id)
    connection.prepare('DELETE FROM attendances WHERE event_id = ?').run(id)
    connection.prepare('DELETE FROM events WHERE id = ?').run(id)
  }

  async createAttendance(input: NewAttendance): Promise<Attendance> {
    const connection = openDb()
    const id = crypto.randomUUID()
    const checkedInAt = new Date().toISOString()

    let flagged = false
    if (input.deviceId) {
      const row = connection
        .prepare(
          `SELECT COUNT(*) AS total,
                  SUM(CASE WHEN identity_value IS NOT NULL AND identity_value <> ? THEN 1 ELSE 0 END) AS different
           FROM attendances WHERE event_id = ? AND device_id = ?`,
        )
        .get(input.identityValue ?? '', input.eventId, input.deviceId) as Row
      const total = Number(row.total)
      const different = Number(row.different ?? 0)
      flagged = different > 0 || total >= 3
    }

    try {
      connection
        .prepare(
          `INSERT INTO attendances (id, event_id, data, display_name, identity_value, checked_in_at, method, input_by, device_id, flagged, status, session_id, client_uuid, identity_key)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          input.eventId,
          JSON.stringify(input.data),
          input.displayName,
          input.identityValue,
          checkedInAt,
          input.method,
          input.inputBy ?? null,
          input.deviceId ?? null,
          flagged ? 1 : 0,
          input.status ?? 'present',
          input.sessionId ?? null,
          input.clientUuid ?? null,
          input.identityKey !== undefined ? input.identityKey : input.identityValue,
        )
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      throw toDatabaseError(error)
    }

    return {
      id,
      eventId: input.eventId,
      data: input.data,
      displayName: input.displayName,
      identityValue: input.identityValue,
      checkedInAt,
      method: input.method,
      inputBy: input.inputBy ?? null,
      deviceId: input.deviceId ?? null,
      flagged,
      status: input.status ?? 'present',
      sessionId: input.sessionId ?? null,
      clientUuid: input.clientUuid ?? null,
      identityKey: input.identityKey !== undefined ? input.identityKey : input.identityValue,
    }
  }

  async listAttendances(eventId: string, options: ListOptions = {}): Promise<Attendance[]> {
    const limit = options.limit ?? 50
    const conditions = ['event_id = ?']
    const values: (string | number)[] = [eventId]
    if (options.before) {
      conditions.push('checked_in_at < ?')
      values.push(options.before)
    }
    if (options.method) {
      conditions.push('method = ?')
      values.push(options.method)
    }
    if (options.flagged !== undefined) {
      conditions.push('flagged = ?')
      values.push(options.flagged ? 1 : 0)
    }
    if (options.sessionId) {
      conditions.push('session_id = ?')
      values.push(options.sessionId)
    }
    if (options.status) {
      conditions.push('status = ?')
      values.push(options.status)
    }
    const term = options.search?.trim().toLowerCase() ?? ''
    // Search filters in JS over a bounded newest-first window so results
    // match the Supabase store exactly, including non-ASCII case folding.
    const queryLimit = term ? Math.min(20000, Math.max(limit * 10, 2000)) : limit
    values.push(queryLimit, options.offset ?? 0)
    const rows = (
      openDb()
        .prepare(
          `SELECT * FROM attendances WHERE ${conditions.join(' AND ')} ORDER BY checked_in_at DESC LIMIT ? OFFSET ?`,
        )
        .all(...values) as Row[]
    ).map(mapAttendance)
    if (!term) return rows
    return rows
      .filter(
        (row) =>
          row.displayName.toLowerCase().includes(term) ||
          (row.identityValue?.toLowerCase().includes(term) ?? false) ||
          Object.values(row.data).some((value) => value.toLowerCase().includes(term)),
      )
      .slice(0, limit)
  }

  async getAttendance(id: string): Promise<Attendance | null> {
    const row = openDb().prepare('SELECT * FROM attendances WHERE id = ?').get(id) as Row | undefined
    return row ? mapAttendance(row) : null
  }

  async getAttendanceByIdentity(
    eventId: string,
    identityValue: string,
    sessionId?: string,
  ): Promise<Attendance | null> {
    const conditions = ['event_id = ?', 'identity_value = ?']
    const values: string[] = [eventId, identityValue]
    if (sessionId) {
      conditions.push('session_id = ?')
      values.push(sessionId)
    }
    const row = openDb()
      .prepare(
        `SELECT * FROM attendances WHERE ${conditions.join(' AND ')}
         ORDER BY (status = 'waitlist') ASC, checked_in_at DESC LIMIT 1`,
      )
      .get(...values) as Row | undefined
    return row ? mapAttendance(row) : null
  }

  async getAttendanceByClientUuid(eventId: string, clientUuid: string): Promise<Attendance | null> {
    const row = openDb()
      .prepare('SELECT * FROM attendances WHERE event_id = ? AND client_uuid = ? LIMIT 1')
      .get(eventId, clientUuid) as Row | undefined
    return row ? mapAttendance(row) : null
  }

  async countAttendancesByEvent(eventIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {}
    for (const eventId of eventIds) counts[eventId] = 0
    if (eventIds.length === 0) return counts
    const placeholders = eventIds.map(() => '?').join(', ')
    const rows = openDb()
      .prepare(
        `SELECT event_id AS eventId, COUNT(*) AS total FROM attendances WHERE event_id IN (${placeholders}) AND status = 'present' GROUP BY event_id`,
      )
      .all(...eventIds) as Row[]
    for (const row of rows) counts[String(row.eventId)] = Number(row.total)
    return counts
  }

  async countFlaggedAttendances(eventId: string): Promise<number> {
    const row = openDb()
      .prepare("SELECT COUNT(*) AS total FROM attendances WHERE event_id = ? AND flagged = 1 AND status = 'present'")
      .get(eventId) as Row
    return Number(row.total)
  }

  async countAttendancesAfter(eventId: string, iso: string): Promise<number> {
    const row = openDb()
      .prepare(
        "SELECT COUNT(*) AS total FROM attendances WHERE event_id = ? AND checked_in_at > ? AND status = 'present'",
      )
      .get(eventId, iso) as Row
    return Number(row.total)
  }

  async clearAttendanceInputBy(userId: string): Promise<void> {
    openDb().prepare('UPDATE attendances SET input_by = NULL WHERE input_by = ?').run(userId)
  }

  async deleteAttendance(id: string): Promise<Attendance | null> {
    const connection = openDb()
    const row = connection.prepare('SELECT * FROM attendances WHERE id = ?').get(id) as
      | Row
      | undefined
    if (!row) return null
    connection.prepare('DELETE FROM attendances WHERE id = ?').run(id)
    return mapAttendance(row)
  }

  async restoreAttendance(input: RestoreAttendance): Promise<Attendance> {
    const connection = openDb()
    const id = crypto.randomUUID()
    try {
      connection
        .prepare(
          `INSERT INTO attendances (id, event_id, data, display_name, identity_value, checked_in_at, method, input_by, device_id, flagged, status, session_id, client_uuid, identity_key)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          input.eventId,
          JSON.stringify(input.data),
          input.displayName,
          input.identityValue,
          input.checkedInAt,
          input.method,
          input.inputBy ?? null,
          input.deviceId ?? null,
          input.flagged ? 1 : 0,
          input.status ?? 'present',
          input.sessionId ?? null,
          input.clientUuid ?? null,
          input.identityKey !== undefined ? input.identityKey : input.identityValue,
        )
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      throw toDatabaseError(error)
    }
    return {
      id,
      eventId: input.eventId,
      data: input.data,
      displayName: input.displayName,
      identityValue: input.identityValue,
      checkedInAt: input.checkedInAt,
      method: input.method,
      inputBy: input.inputBy ?? null,
      deviceId: input.deviceId ?? null,
      flagged: input.flagged ?? false,
      status: input.status ?? 'present',
      sessionId: input.sessionId ?? null,
      clientUuid: input.clientUuid ?? null,
      identityKey: input.identityKey !== undefined ? input.identityKey : input.identityValue,
    }
  }

  async setUserRole(id: string, role: Role): Promise<void> {
    openDb().prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id)
  }

  async updateUserProfile(id: string, patch: { name: string; username: string }): Promise<User | null> {
    openDb().prepare('UPDATE users SET name = ?, username = ? WHERE id = ?').run(
      patch.name,
      patch.username,
      id,
    )
    return this.findUserById(id)
  }

  async updateAttendance(id: string, patch: AttendancePatch): Promise<Attendance | null> {
    const connection = openDb()
    const sets: string[] = []
    const values: Array<string | number | null> = []
    if (patch.data !== undefined) {
      sets.push('data = ?')
      values.push(JSON.stringify(patch.data))
    }
    if (patch.displayName !== undefined) {
      sets.push('display_name = ?')
      values.push(patch.displayName)
    }
    if (patch.identityValue !== undefined) {
      sets.push('identity_value = ?')
      values.push(patch.identityValue)
    }
    if (patch.identityKey !== undefined) {
      sets.push('identity_key = ?')
      values.push(patch.identityKey)
    } else if (patch.identityValue !== undefined) {
      sets.push('identity_key = ?')
      values.push(patch.identityValue)
    }
    if (patch.flagged !== undefined) {
      sets.push('flagged = ?')
      values.push(patch.flagged ? 1 : 0)
    }
    if (patch.status !== undefined) {
      sets.push('status = ?')
      values.push(patch.status)
    }
    if (patch.sessionId !== undefined) {
      sets.push('session_id = ?')
      values.push(patch.sessionId)
    }
    if (sets.length > 0) {
      try {
        connection.prepare(`UPDATE attendances SET ${sets.join(', ')} WHERE id = ?`).run(...values, id)
      } catch (error) {
        if (isUniqueViolation(error)) throw new DuplicateIdentityError()
        throw toDatabaseError(error)
      }
    }
    const row = connection.prepare('SELECT * FROM attendances WHERE id = ?').get(id) as
      | Row
      | undefined
    return row ? mapAttendance(row) : null
  }

  async countAttendances(eventId: string, options?: CountOptions): Promise<number> {
    const conditions = ['event_id = ?', 'status = ?']
    const values: string[] = [eventId, options?.status ?? 'present']
    if (options?.sessionId) {
      conditions.push('session_id = ?')
      values.push(options.sessionId)
    }
    const row = openDb()
      .prepare(`SELECT COUNT(*) AS total FROM attendances WHERE ${conditions.join(' AND ')}`)
      .get(...values) as Row
    return Number(row.total)
  }

  async listSessions(eventId: string): Promise<EventSession[]> {
    const rows = openDb()
      .prepare('SELECT * FROM event_sessions WHERE event_id = ? ORDER BY open_at ASC')
      .all(eventId) as Row[]
    return rows.map(mapSession)
  }

  async createSession(input: NewSession): Promise<EventSession> {
    const session: EventSession = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }
    openDb()
      .prepare(
        'INSERT INTO event_sessions (id, event_id, name, open_at, close_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(session.id, session.eventId, session.name, session.openAt, session.closeAt, session.createdAt)
    return session
  }

  async deleteSession(id: string): Promise<void> {
    const connection = openDb()
    connection.prepare('UPDATE attendances SET session_id = NULL WHERE session_id = ?').run(id)
    connection.prepare('DELETE FROM event_sessions WHERE id = ?').run(id)
  }

  async listEventMembers(eventId: string): Promise<EventMember[]> {
    const rows = openDb()
      .prepare('SELECT * FROM event_members WHERE event_id = ? ORDER BY created_at ASC')
      .all(eventId) as Row[]
    return rows.map(mapMember)
  }

  async addEventMember(eventId: string, userId: string): Promise<void> {
    openDb()
      .prepare('INSERT OR IGNORE INTO event_members (event_id, user_id, created_at) VALUES (?, ?, ?)')
      .run(eventId, userId, new Date().toISOString())
  }

  async removeEventMember(eventId: string, userId: string): Promise<void> {
    openDb().prepare('DELETE FROM event_members WHERE event_id = ? AND user_id = ?').run(eventId, userId)
  }

  async listAccessibleEvents(userId: string): Promise<EventRecord[]> {
    const rows = openDb()
      .prepare(
        `SELECT * FROM events WHERE created_by = ?
         OR id IN (SELECT event_id FROM event_members WHERE user_id = ?)
         ORDER BY created_at DESC`,
      )
      .all(userId, userId) as Row[]
    return rows.map(mapEvent)
  }

  async recordAudit(entry: NewAudit): Promise<void> {
    openDb()
      .prepare(
        'INSERT INTO attendance_audit (id, event_id, attendance_id, actor_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        crypto.randomUUID(),
        entry.eventId,
        entry.attendanceId,
        entry.actorId,
        entry.action,
        entry.detail,
        new Date().toISOString(),
      )
  }

  async listAudit(attendanceId: string): Promise<AuditEntry[]> {
    const rows = openDb()
      .prepare('SELECT * FROM attendance_audit WHERE attendance_id = ? ORDER BY created_at DESC')
      .all(attendanceId) as Row[]
    return rows.map(mapAudit)
  }

  async listAuditForAttendances(attendanceIds: string[]): Promise<AuditEntry[]> {
    if (attendanceIds.length === 0) return []
    const placeholders = attendanceIds.map(() => '?').join(', ')
    const rows = openDb()
      .prepare(
        `SELECT * FROM attendance_audit WHERE attendance_id IN (${placeholders}) ORDER BY created_at DESC`,
      )
      .all(...attendanceIds) as Row[]
    return rows.map(mapAudit)
  }

  async createTemplate(input: NewTemplate): Promise<EventTemplate> {
    const template: EventTemplate = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }
    openDb()
      .prepare(
        'INSERT INTO event_templates (id, owner_id, name, form_schema, identity_field, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        template.id,
        template.ownerId,
        template.name,
        JSON.stringify(template.formSchema),
        template.identityField,
        template.createdAt,
      )
    return template
  }

  async listTemplates(ownerId: string): Promise<EventTemplate[]> {
    const rows = openDb()
      .prepare('SELECT * FROM event_templates WHERE owner_id = ? ORDER BY created_at DESC')
      .all(ownerId) as Row[]
    return rows.map(mapTemplate)
  }

  async deleteTemplate(id: string): Promise<void> {
    openDb().prepare('DELETE FROM event_templates WHERE id = ?').run(id)
  }

  async createInvite(input: NewInvite): Promise<InviteRecord> {
    const invite: InviteRecord = {
      id: crypto.randomUUID(),
      tokenHash: input.tokenHash,
      createdBy: input.createdBy,
      expiresAt: input.expiresAt,
      usedAt: null,
      createdAt: new Date().toISOString(),
    }
    openDb()
      .prepare(
        'INSERT INTO invite_tokens (id, token_hash, created_by, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(invite.id, invite.tokenHash, invite.createdBy, invite.expiresAt, null, invite.createdAt)
    return invite
  }

  async getInviteByHash(tokenHash: string): Promise<InviteRecord | null> {
    const row = openDb()
      .prepare('SELECT * FROM invite_tokens WHERE token_hash = ?')
      .get(tokenHash) as Row | undefined
    return row ? mapInvite(row) : null
  }

  async markInviteUsed(id: string): Promise<boolean> {
    const result = openDb()
      .prepare('UPDATE invite_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL')
      .run(new Date().toISOString(), id)
    return Number(result.changes) > 0
  }

  async bumpSessionVersion(userId: string): Promise<void> {
    openDb()
      .prepare('UPDATE users SET session_version = COALESCE(session_version, 0) + 1 WHERE id = ?')
      .run(userId)
  }
}

export const sqliteStore: Store = new SqliteStore()
