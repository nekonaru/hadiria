import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/dal'
import { canAccessEvent, pickActiveSession } from '@/lib/events/access'
import { getStore } from '@/lib/db'
import { appUrl } from '@/lib/env'
import { renderQrSvg } from '@/lib/qr/render'
import { makeQrToken, secondsLeftInSlot } from '@/lib/qr/token'
import { QrScreen } from './qr-screen'

export const metadata: Metadata = {
  title: 'Layar QR',
}

export default async function ScreenPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event || !(await canAccessEvent(user, event))) notFound()

  const headerStore = await headers()
  const origin =
    appUrl() ??
    `${headerStore.get('x-forwarded-proto') ?? 'http'}://${headerStore.get('host')}`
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

  return (
    <QrScreen
      eventId={event.id}
      eventTitle={event.title}
      initial={{
        svg,
        url,
        count,
        secondsLeft: secondsLeftInSlot(),
        dynamic,
        sessionName: activeSession?.name ?? null,
        capacity: event.capacity ?? null,
        lastName: recent[0]?.displayName ?? null,
        recent: recent.map((row) => row.displayName),
      }}
    />
  )
}
