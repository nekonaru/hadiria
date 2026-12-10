import { getCurrentUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { parseAttendanceFilters } from '@/lib/events/filters'
import { buildAttendanceExport, exportFilename } from '@/lib/events/export'
import { toCsv } from '@/lib/shared/csv'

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

  return new Response(toCsv(headers, rows), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${exportFilename(event, 'csv')}"`,
      'cache-control': 'no-store',
    },
  })
}
