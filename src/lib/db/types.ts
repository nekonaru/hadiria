export type Role = 'admin' | 'panitia'

export interface User {
  id: string
  name: string
  username: string
  passwordHash: string
  role: Role
  createdAt: string
  sessionVersion?: number
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'email'
  | 'phone'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'time'
  | 'url'
  | 'section'

export interface FormField {
  key: string
  label: string
  type: FieldType
  required: boolean
  options?: string[]
  pattern?: string
  placeholder?: string
  help?: string
  maxLength?: number
  allowOther?: boolean
  showIf?: { key: string; equals: string }
}

export type EventStatus = 'draft' | 'open' | 'closed'
export type QrMode = 'static' | 'dynamic'

export interface EventRecord {
  id: string
  title: string
  description: string
  location: string
  eventDate: string
  openAt: string
  closeAt: string
  qrMode: QrMode
  qrSecret: string
  status: EventStatus
  formSchema: FormField[]
  identityField: string | null
  createdBy: string
  createdAt: string
  capacity?: number | null
  waitlistEnabled?: boolean
  lateAfter?: string | null
  identityScope?: 'event' | 'session'
}

export interface EventSession {
  id: string
  eventId: string
  name: string
  openAt: string
  closeAt: string
  createdAt: string
}

export type NewSession = Omit<EventSession, 'id' | 'createdAt'>

export interface EventMember {
  eventId: string
  userId: string
  createdAt: string
}

export interface AuditEntry {
  id: string
  eventId: string
  attendanceId: string
  actorId: string | null
  action: string
  detail: string
  createdAt: string
}

export type NewAudit = Omit<AuditEntry, 'id' | 'createdAt'>

export interface EventTemplate {
  id: string
  ownerId: string
  name: string
  formSchema: FormField[]
  identityField: string | null
  createdAt: string
}

export type NewTemplate = Omit<EventTemplate, 'id' | 'createdAt'>

export interface InviteRecord {
  id: string
  tokenHash: string
  createdBy: string
  expiresAt: string
  usedAt: string | null
  createdAt: string
}

export type NewInvite = Omit<InviteRecord, 'id' | 'createdAt' | 'usedAt' | 'tokenHash'> & {
  tokenHash: string
}

export type AttendanceMethod = 'qr' | 'manual'
export type AttendanceStatus = 'present' | 'waitlist'

export interface Attendance {
  id: string
  eventId: string
  data: Record<string, string>
  displayName: string
  identityValue: string | null
  checkedInAt: string
  method: AttendanceMethod
  inputBy: string | null
  deviceId: string | null
  flagged: boolean
  status?: AttendanceStatus
  sessionId?: string | null
  clientUuid?: string | null
  identityKey?: string | null
}

export type NewUser = Omit<User, 'id' | 'createdAt' | 'sessionVersion'>
export type NewEvent = Omit<EventRecord, 'id' | 'createdAt'>
export interface NewAttendance {
  eventId: string
  data: Record<string, string>
  displayName: string
  identityValue: string | null
  method: AttendanceMethod
  inputBy?: string | null
  deviceId?: string | null
  status?: AttendanceStatus
  sessionId?: string | null
  clientUuid?: string | null
  identityKey?: string | null
}

export type EventPatch = Partial<
  Pick<
    EventRecord,
    | 'title'
    | 'description'
    | 'location'
    | 'eventDate'
    | 'openAt'
    | 'closeAt'
    | 'qrMode'
    | 'status'
    | 'formSchema'
    | 'identityField'
    | 'capacity'
    | 'waitlistEnabled'
    | 'lateAfter'
    | 'identityScope'
  >
>

export interface Store {
  createUser(input: NewUser): Promise<User>
  findUserByUsername(username: string): Promise<User | null>
  findUserById(id: string): Promise<User | null>
  countUsers(): Promise<number>
  listUsers(): Promise<User[]>
  updateUserPassword(id: string, passwordHash: string): Promise<void>
  deleteUser(id: string): Promise<void>
  createEvent(input: NewEvent): Promise<EventRecord>
  getEvent(id: string): Promise<EventRecord | null>
  listEvents(ownerId: string | null): Promise<EventRecord[]>
  updateEvent(id: string, patch: EventPatch): Promise<EventRecord | null>
  deleteEvent(id: string): Promise<void>
  createAttendance(input: NewAttendance): Promise<Attendance>
  getAttendance(id: string): Promise<Attendance | null>
  getAttendanceByIdentity(
    eventId: string,
    identityValue: string,
    sessionId?: string,
  ): Promise<Attendance | null>
  getAttendanceByClientUuid(eventId: string, clientUuid: string): Promise<Attendance | null>
  countAttendancesByEvent(eventIds: string[]): Promise<Record<string, number>>
  countFlaggedAttendances(eventId: string): Promise<number>
  countAttendancesAfter(eventId: string, iso: string): Promise<number>
  listAuditForAttendances(attendanceIds: string[]): Promise<AuditEntry[]>
  clearAttendanceInputBy(userId: string): Promise<void>
  listSessions(eventId: string): Promise<EventSession[]>
  createSession(input: NewSession): Promise<EventSession>
  deleteSession(id: string): Promise<void>
  listEventMembers(eventId: string): Promise<EventMember[]>
  addEventMember(eventId: string, userId: string): Promise<void>
  removeEventMember(eventId: string, userId: string): Promise<void>
  listAccessibleEvents(userId: string): Promise<EventRecord[]>
  recordAudit(entry: NewAudit): Promise<void>
  listAudit(attendanceId: string): Promise<AuditEntry[]>
  createTemplate(input: NewTemplate): Promise<EventTemplate>
  listTemplates(ownerId: string): Promise<EventTemplate[]>
  deleteTemplate(id: string): Promise<void>
  createInvite(input: NewInvite): Promise<InviteRecord>
  getInviteByHash(tokenHash: string): Promise<InviteRecord | null>
  markInviteUsed(id: string): Promise<boolean>
  bumpSessionVersion(userId: string): Promise<void>
  listAttendances(eventId: string, options?: ListOptions): Promise<Attendance[]>
  countAttendances(eventId: string, options?: CountOptions): Promise<number>
  deleteAttendance(id: string): Promise<Attendance | null>
  restoreAttendance(input: RestoreAttendance): Promise<Attendance>
  updateAttendance(id: string, patch: AttendancePatch): Promise<Attendance | null>
  setUserRole(id: string, role: Role): Promise<void>
  updateUserProfile(id: string, patch: { name: string; username: string }): Promise<User | null>
}

export interface AttendancePatch {
  data?: Record<string, string>
  displayName?: string
  identityValue?: string | null
  identityKey?: string | null
  flagged?: boolean
  status?: AttendanceStatus
  sessionId?: string | null
}

export interface RestoreAttendance extends NewAttendance {
  checkedInAt: string
  flagged?: boolean
}

export interface ListOptions {
  limit?: number
  offset?: number
  before?: string
  search?: string
  method?: AttendanceMethod
  flagged?: boolean
  sessionId?: string
  status?: AttendanceStatus
}

export interface CountOptions {
  sessionId?: string
  status?: AttendanceStatus
}
