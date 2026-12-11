import { getCurrentUser } from '@/lib/auth/dal'
import { canAccessEvent, pickActiveSession } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { renderQrSvg } from '@/lib/qr/render'
import { makeQrToken, secondsLeftInSlot } from '@/lib/qr/token'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 })

  const { id } = await params
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) {
    return Response.json({ error: 'not found' }, { status: 404 })
  }

  const origin = appUrl() ?? new URL(request.url).origin
  const dynamic = event.qrMode === 'dynamic'
  const token = dynamic ? makeQrToken(event.id, event.qrSecret) : null
  const url = token ? `${origin}/a/${event.id}?t=${encodeURIComponent(token)}` : `${origin}/a/${event.id}`
  const svg = await renderQrSvg(url)
  const [count, recent, sessions] = await Promise.all([
    store.countAttendances(id),
    store.listAttendances(id, { limit: 5, status: 'present' }),
    store.listSessions(id),
  ])
  const activeSession = pickActiveSession(sessions)

  return Response.json(
    {
      svg,
      url,
      count,
      secondsLeft: secondsLeftInSlot(),
      dynamic,
      sessionName: activeSession?.name ?? null,
      capacity: event.capacity ?? null,
      lastName: recent[0]?.displayName ?? null,
      recent: recent.map((row) => row.displayName),
    },
    { headers: { 'cache-control': 'no-store' } },
  )
}
