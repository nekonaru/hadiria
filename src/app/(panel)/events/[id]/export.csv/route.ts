import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent } from '@/lib/events/access'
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

  const responseHeaders: Record<string, string> = {
    'content-type': 'text/csv; charset=utf-8',
    'content-disposition': `attachment; filename="${exportFilename(event, 'csv')}"`,
    'cache-control': 'no-store',
    'x-hadiria-export-rows': String(attendances.length),
  }
  if (attendances.length >= 10000) responseHeaders['x-hadiria-truncated'] = 'true'

  return new Response(toCsv(headers, rows), {
    headers: responseHeaders,
  })
}
