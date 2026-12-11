import { describe, expect, it } from 'vitest'
import type { Attendance, EventRecord, User } from '@/lib/db/types'
import { buildAttendanceExport, exportFilename } from '@/lib/events/export'

const EVENT: EventRecord = {
  id: 'event-1',
  title: 'Seminar Teknologi Kampus',
  description: '',
  location: 'Aula',
  eventDate: '2026-12-10',
  openAt: '2026-12-10T01:00:00.000Z',
  closeAt: '2026-12-10T07:00:00.000Z',
  qrMode: 'static',
  qrSecret: 'secret',
  status: 'open',
  formSchema: [
    { key: 'nama', label: 'Nama', type: 'text', required: true },
    { key: 'nim', label: 'NIM', type: 'number', required: true },
  ],
  identityField: 'nim',
  createdBy: 'user-1',
  createdAt: '2026-12-10T00:00:00.000Z',
}

const USER: User = {
  id: 'user-1',
  name: 'Panitia Satu',
  username: 'panitia',
  passwordHash: 'hash',
  role: 'admin',
  createdAt: '2026-12-10T00:00:00.000Z',
}

function attendance(overrides: Partial<Attendance>): Attendance {
  return {
    id: 'attendance-1',
    eventId: EVENT.id,
    data: { nama: 'Sari', nim: '2210512034' },
    displayName: 'Sari',
    identityValue: '2210512034',
    checkedInAt: '2026-12-10T02:00:00.000Z',
    method: 'qr',
    inputBy: null,
    deviceId: null,
    flagged: false,
    ...overrides,
  }
}

describe('attendance export', () => {
  it('uses the form labels as columns and keeps values in order', () => {
    const { headers, rows } = buildAttendanceExport(EVENT, [attendance({})], [USER])
    expect(headers).toEqual([
      'Waktu',
      'Nama',
      'Metode',
      'Diinput oleh',
      'Sesi',
      'Status',
      'Terlambat',
      'Ditandai',
      'Nama',
      'NIM',
    ])
    expect(rows[0]).toContain('Sari')
    expect(rows[0]).toContain('2210512034')
  })

  it('exports no form columns when the selection is explicitly empty', () => {
    const { headers, rows } = buildAttendanceExport(EVENT, [attendance({})], [USER], [])
    expect(headers).toEqual(['Waktu', 'Nama', 'Metode', 'Diinput oleh', 'Sesi', 'Status', 'Terlambat', 'Ditandai'])
    expect(rows[0]).toHaveLength(8)
  })

  it('adds session, status and late columns', () => {
    const event = { ...EVENT, lateAfter: '2026-12-10T02:30:00.000Z' }
    const session = {
      id: 'session-1',
      eventId: EVENT.id,
      name: 'Hari 1',
      openAt: '2026-12-10T01:00:00.000Z',
      closeAt: '2026-12-10T05:00:00.000Z',
      createdAt: '2026-12-10T00:00:00.000Z',
    }
    const { headers, rows } = buildAttendanceExport(
      event,
      [attendance({ sessionId: 'session-1', status: 'present' })],
      [USER],
      null,
      [session],
    )
    expect(headers).toContain('Sesi')
    expect(headers).toContain('Terlambat')
    const row = rows[0]
    expect(row[headers.indexOf('Sesi')]).toBe('Hari 1')
    expect(row[headers.indexOf('Status')]).toBe('Hadir')
    expect(row[headers.indexOf('Terlambat')]).toBe('')
  })

  it('shows the organizer name for manual rows instead of the user id', () => {
    const { rows } = buildAttendanceExport(
      EVENT,
      [attendance({ method: 'manual', inputBy: 'user-1' })],
      [USER],
    )
    expect(rows[0][3]).toBe('Panitia Satu')
  })

  it('falls back to the raw id when the user is unknown', () => {
    const { rows } = buildAttendanceExport(
      EVENT,
      [attendance({ method: 'manual', inputBy: 'user-hilang' })],
      [USER],
    )
    expect(rows[0][3]).toBe('user-hilang')
  })

  it('marks flagged rows', () => {
    const { rows } = buildAttendanceExport(EVENT, [attendance({ flagged: true })], [USER])
    expect(rows[0][7]).toBe('ya')
  })

  it('keeps legacy answer keys when all columns are exported', () => {
    const legacy = attendance({ data: { nama: 'Sari', nim: '2210512034', prodi_lama: 'Informatika' } })
    const { headers, rows } = buildAttendanceExport(EVENT, [legacy], [USER])
    expect(headers).toContain('prodi_lama')
    expect(rows[0]).toContain('Informatika')
  })

  it('builds a safe filename', () => {
    expect(exportFilename(EVENT, 'csv')).toBe('hadiria-seminar-teknologi-kampus-2026-12-10.csv')
  })
})
