import crypto from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { getEnv } from '../env'
import { DuplicateIdentityError, isUniqueViolation, toDatabaseError } from './errors'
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

const SCHEMA = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'panitia',
  created_at TEXT NOT NULL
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
  created_at TEXT NOT NULL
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
  flagged INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_attendances_event_identity
  ON attendances(event_id, identity_value) WHERE identity_value IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_attendances_event_time
  ON attendances(event_id, checked_in_at DESC);
CREATE INDEX IF NOT EXISTS ix_attendances_device
  ON attendances(event_id, device_id);
`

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
}

class SqliteStore implements Store {
  async createUser(input: NewUser): Promise<User> {
    const user: User = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }
    openDb()
      .prepare(
        'INSERT INTO users (id, name, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(user.id, user.name, user.username, user.passwordHash, user.role, user.createdAt)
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
    openDb().prepare('DELETE FROM users WHERE id = ?').run(id)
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
        `INSERT INTO events (id, title, description, location, event_date, open_at, close_at, qr_mode, qr_secret, status, form_schema, identity_field, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      const values = entries.map(([key, value]) =>
        key === 'formSchema' ? JSON.stringify(value) : (value as string | null),
      )
      openDb().prepare(`UPDATE events SET ${sets.join(', ')} WHERE id = ?`).run(...values, id)
    }
    return this.getEvent(id)
  }

  async deleteEvent(id: string): Promise<void> {
    const connection = openDb()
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
          `INSERT INTO attendances (id, event_id, data, display_name, identity_value, checked_in_at, method, input_by, device_id, flagged)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    const term = options.search?.trim().toLowerCase() ?? ''
    // Search filters in JS over a bounded newest-first window so results
    // match the Supabase store exactly, including non-ASCII case folding.
    const queryLimit = term ? Math.min(20000, Math.max(limit * 10, limit)) : limit
    values.push(queryLimit)
    const rows = (
      openDb()
        .prepare(
          `SELECT * FROM attendances WHERE ${conditions.join(' AND ')} ORDER BY checked_in_at DESC LIMIT ?`,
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

  async countAttendancesByEvent(eventIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {}
    for (const eventId of eventIds) counts[eventId] = 0
    if (eventIds.length === 0) return counts
    const placeholders = eventIds.map(() => '?').join(', ')
    const rows = openDb()
      .prepare(
        `SELECT event_id AS eventId, COUNT(*) AS total FROM attendances WHERE event_id IN (${placeholders}) GROUP BY event_id`,
      )
      .all(...eventIds) as Row[]
    for (const row of rows) counts[String(row.eventId)] = Number(row.total)
    return counts
  }

  async countFlaggedAttendances(eventId: string): Promise<number> {
    const row = openDb()
      .prepare('SELECT COUNT(*) AS total FROM attendances WHERE event_id = ? AND flagged = 1')
      .get(eventId) as Row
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
          `INSERT INTO attendances (id, event_id, data, display_name, identity_value, checked_in_at, method, input_by, device_id, flagged)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    try {
      connection
        .prepare('UPDATE attendances SET data = ?, display_name = ?, identity_value = ? WHERE id = ?')
        .run(JSON.stringify(patch.data), patch.displayName, patch.identityValue, id)
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateIdentityError()
      throw toDatabaseError(error)
    }
    const row = connection.prepare('SELECT * FROM attendances WHERE id = ?').get(id) as
      | Row
      | undefined
    return row ? mapAttendance(row) : null
  }

  async countAttendances(eventId: string): Promise<number> {
    const row = openDb()
      .prepare('SELECT COUNT(*) AS total FROM attendances WHERE event_id = ?')
      .get(eventId) as Row
    return Number(row.total)
  }
}

export const sqliteStore: Store = new SqliteStore()
