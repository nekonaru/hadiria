export type Role = 'admin' | 'panitia'

export interface User {
  id: string
  name: string
  username: string
  passwordHash: string
  role: Role
  createdAt: string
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
}

export type AttendanceMethod = 'qr' | 'manual'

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
}

export type NewUser = Omit<User, 'id' | 'createdAt'>
export type NewEvent = Omit<EventRecord, 'id' | 'createdAt'>
export interface NewAttendance {
  eventId: string
  data: Record<string, string>
  displayName: string
  identityValue: string | null
  method: AttendanceMethod
  inputBy?: string | null
  deviceId?: string | null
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
  countAttendancesByEvent(eventIds: string[]): Promise<Record<string, number>>
  countFlaggedAttendances(eventId: string): Promise<number>
  clearAttendanceInputBy(userId: string): Promise<void>
  listAttendances(eventId: string, options?: ListOptions): Promise<Attendance[]>
  countAttendances(eventId: string): Promise<number>
  deleteAttendance(id: string): Promise<Attendance | null>
  restoreAttendance(input: RestoreAttendance): Promise<Attendance>
  updateAttendance(id: string, patch: AttendancePatch): Promise<Attendance | null>
  setUserRole(id: string, role: Role): Promise<void>
  updateUserProfile(id: string, patch: { name: string; username: string }): Promise<User | null>
}

export interface AttendancePatch {
  data: Record<string, string>
  displayName: string
  identityValue: string | null
}

export interface RestoreAttendance extends NewAttendance {
  checkedInAt: string
  flagged?: boolean
}

export interface ListOptions {
  limit?: number
  before?: string
  search?: string
  method?: AttendanceMethod
}
