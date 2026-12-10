import writeXlsxFile from 'write-excel-file/node'
import { getCurrentUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { buildAttendanceExport, exportFilename } from '@/lib/events/export'
import { parseAttendanceFilters } from '@/lib/events/filters'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || (event.createdBy !== user.id && user.role !== 'admin')) {
    return new Response('Not found', { status: 404 })
  }

  const filters = parseAttendanceFilters(new URL(request.url).searchParams)
  const columns = (new URL(request.url).searchParams.get('cols') ?? '')
    .split(',')
    .filter(Boolean)
  const attendances = await store.listAttendances(id, { limit: 10000, ...filters })
  const users = await store.listUsers()
  const { headers, rows } = buildAttendanceExport(event, attendances, users, columns)

  const data = [
    headers.map((header) => ({ value: header, fontWeight: 'bold' as const })),
    ...rows.map((row) => row.map((value) => ({ value }))),
  ]
  const buffer = await writeXlsxFile(data, { sheet: 'Kehadiran' }).toBuffer()

  return new Response(new Uint8Array(buffer), {
    headers: {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': `attachment; filename="${exportFilename(event, 'xlsx')}"`,
      'cache-control': 'no-store',
    },
  })
}
