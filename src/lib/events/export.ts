import type { Attendance, EventRecord, EventSession, User } from '@/lib/db/types'
import { answerForDisplay } from '@/lib/events/schema'
import { formatDateTime } from '@/lib/shared/format'

export function buildAttendanceExport(
  event: EventRecord,
  attendances: Attendance[],
  users: User[],
  columns: string[] | null = null,
  sessions: EventSession[] = [],
): { headers: string[]; rows: string[][] } {
  const userNames = new Map(users.map((user) => [user.id, user.name]))
  const sessionNames = new Map(sessions.map((session) => [session.id, session.name]))
  const fields = event.formSchema.filter(
    (field) => field.type !== 'section' && (columns === null || columns.includes(field.key)),
  )
  // Answers saved before a field was renamed or removed would otherwise
  // vanish from exports. When every column is requested, append those
  // legacy keys after the current fields.
  const schemaKeys = new Set(event.formSchema.map((field) => field.key))
  const extraKeys: string[] = []
  if (columns === null) {
    for (const attendance of attendances) {
      for (const key of Object.keys(attendance.data)) {
        if (!schemaKeys.has(key) && !extraKeys.includes(key)) extraKeys.push(key)
      }
    }
  }
  const headers = [
    'Waktu',
    'Nama',
    'Metode',
    'Diinput oleh',
    'Sesi',
    'Status',
    'Terlambat',
    'Ditandai',
    ...fields.map((field) => field.label),
    ...extraKeys,
  ]
  const lateAfterMs = event.lateAfter ? new Date(event.lateAfter).getTime() : null
  const rows = attendances.map((attendance) => [
    formatDateTime(attendance.checkedInAt),
    attendance.displayName,
    attendance.method,
    attendance.method === 'manual'
      ? userNames.get(attendance.inputBy ?? '') ?? attendance.inputBy ?? ''
      : '',
    attendance.sessionId ? (sessionNames.get(attendance.sessionId) ?? '') : '',
    attendance.status === 'waitlist' ? 'Daftar tunggu' : 'Hadir',
    lateAfterMs !== null &&
    new Date(attendance.checkedInAt).getTime() > lateAfterMs &&
    attendance.status !== 'waitlist'
      ? 'ya'
      : '',
    attendance.flagged ? 'ya' : '',
    ...fields.map((field) => answerForDisplay(field, attendance.data[field.key])),
    ...extraKeys.map((key) => attendance.data[key] ?? ''),
  ])
  return { headers, rows }
}

export function exportFilename(event: EventRecord, extension: string): string {
  const slug =
    event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'event'
  return `hadiria-${slug}-${event.eventDate}.${extension}`
}
