import { getCurrentUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'
import { toCsv } from '@/lib/shared/csv'
import { formatDateTime } from '@/lib/shared/format'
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
  const attendances = await store.listAttendances(id, { limit: 10000, ...filters })
  const headers = [
    'Waktu',
    'Nama',
    'Metode',
    'Diinput oleh',
    'Ditandai',
    ...event.formSchema.map((field) => field.label),
  ]
  const rows = attendances.map((attendance) => [
    formatDateTime(attendance.checkedInAt),
    attendance.displayName,
    attendance.method,
    attendance.method === 'manual' ? attendance.inputBy ?? '' : '',
    attendance.flagged ? 'ya' : '',
    ...event.formSchema.map((field) => attendance.data[field.key] ?? ''),
  ])

  const slug =
    event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'event'

  return new Response(toCsv(headers, rows), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="hadiria-${slug}-${event.eventDate}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
