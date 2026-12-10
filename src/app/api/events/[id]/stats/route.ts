import { getCurrentUser } from '@/lib/auth/dal'
import { getStore } from '@/lib/db'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || (event.createdBy !== user.id && user.role !== 'admin')) {
    return Response.json({ error: 'not found' }, { status: 404 })
  }

  const [recent, count] = await Promise.all([
    store.listAttendances(id, { limit: 20 }),
    store.countAttendances(id),
  ])
  return Response.json(
    {
      count,
      recent: recent.map((attendance) => ({
        name: attendance.displayName,
        time: attendance.checkedInAt,
        method: attendance.method,
        flagged: attendance.flagged,
      })),
    },
    { headers: { 'cache-control': 'no-store' } },
  )
}
