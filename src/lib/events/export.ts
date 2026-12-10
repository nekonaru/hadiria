import type { Attendance, EventRecord, User } from '@/lib/db/types'
import { formatDateTime } from '@/lib/shared/format'

export function buildAttendanceExport(
  event: EventRecord,
  attendances: Attendance[],
  users: User[],
  columns: string[] | null = null,
): { headers: string[]; rows: string[][] } {
  const userNames = new Map(users.map((user) => [user.id, user.name]))
  const fields = event.formSchema.filter(
    (field) => field.type !== 'section' && (columns === null || columns.includes(field.key)),
  )
  const headers = [
    'Waktu',
    'Nama',
    'Metode',
    'Diinput oleh',
    'Ditandai',
    ...fields.map((field) => field.label),
  ]
  const rows = attendances.map((attendance) => [
    formatDateTime(attendance.checkedInAt),
    attendance.displayName,
    attendance.method,
    attendance.method === 'manual'
      ? userNames.get(attendance.inputBy ?? '') ?? attendance.inputBy ?? ''
      : '',
    attendance.flagged ? 'ya' : '',
    ...fields.map((field) => attendance.data[field.key] ?? ''),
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
