import writeXlsxFile from 'write-excel-file/node'
import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { buildAttendanceExport, exportFilename } from '@/lib/events/export'
import { parseAttendanceFilters } from '@/lib/events/filters'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) {
    return new Response('Not found', { status: 404 })
  }

  const searchParams = new URL(request.url).searchParams
  const filters = parseAttendanceFilters(searchParams)
  const columns = searchParams.has('cols')
    ? searchParams.getAll('cols').flatMap((value) => value.split(',')).filter(Boolean)
    : null
  const [attendances, users, sessions] = await Promise.all([
    store.listAttendances(id, { limit: 10000, ...filters }),
    store.listUsers(),
    store.listSessions(id),
  ])
  const { headers, rows } = buildAttendanceExport(event, attendances, users, columns, sessions)

  const data = [
    headers.map((header) => ({ value: header, fontWeight: 'bold' as const })),
    ...rows.map((row) => row.map((value) => ({ value }))),
  ]
  const present = attendances.filter((a) => a.status !== 'waitlist')
  const perDay = new Map<string, number>()
  for (const a of present) {
    const day = a.checkedInAt.slice(0, 10)
    perDay.set(day, (perDay.get(day) ?? 0) + 1)
  }
  const summaryRows: Array<Array<{ value: string | number; fontWeight?: 'bold' }>> = [
    [{ value: 'Ringkasan', fontWeight: 'bold' }, { value: 'Jumlah', fontWeight: 'bold' }],
    ...(filters.search || filters.method || filters.flagged || filters.sessionId
      ? [[{ value: 'Catatan' }, { value: 'Ringkasan mengikuti filter aktif' }]]
      : []),
    [{ value: 'Hadir' }, { value: present.length }],
    [{ value: 'Daftar tunggu' }, { value: attendances.length - present.length }],
    [{ value: 'Ditandai mencurigakan' }, { value: attendances.filter((a) => a.flagged).length }],
    ...sessions.map((session) => [
      { value: `Sesi ${session.name}` },
      { value: present.filter((a) => a.sessionId === session.id).length },
    ]),
    ...[...perDay.entries()].sort().map(([day, count]) => [
      { value: `Tanggal ${day}` },
      { value: count },
    ]),
  ]
  const buffer = await writeXlsxFile([
    { data, sheet: 'Kehadiran' },
    { data: summaryRows, sheet: 'Ringkasan' },
  ]).toBuffer()

  const responseHeaders: Record<string, string> = {
    'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'content-disposition': `attachment; filename="${exportFilename(event, 'xlsx')}"`,
    'cache-control': 'no-store',
    'x-hadiria-export-rows': String(attendances.length),
  }
  if (attendances.length >= 10000) responseHeaders['x-hadiria-truncated'] = 'true'

  return new Response(new Uint8Array(buffer), {
    headers: responseHeaders,
  })
}
