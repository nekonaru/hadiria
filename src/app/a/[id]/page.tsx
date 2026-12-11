import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ConnectionStatus } from '@/components/connection-status'
import { InstallPrompt } from '@/components/install-prompt'
import { ThemeToggle } from '@/components/theme-toggle'
import { getStore } from '@/lib/db'
import { pickActiveSession } from '@/lib/events/access'
import { formatDate, formatTime } from '@/lib/shared/format'
import { makeTicket } from '@/lib/qr/ticket'
import { verifyQrToken } from '@/lib/qr/token'
import { AttendForm } from './attend-form'

export const metadata: Metadata = {
  title: 'Absen',
}

export default async function AttendPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ t?: string | string[] }>
}) {
  const { id } = await params
  const query = await searchParams
  const store = getStore()
  const event = await store.getEvent(id)
  if (!event) notFound()

  const now = new Date()
  const inWindow = now >= new Date(event.openAt) && now <= new Date(event.closeAt)
  const open = event.status === 'open' && inWindow

  let blocked: string | null = null
  if (event.qrMode === 'dynamic') {
    const token = typeof query.t === 'string' ? query.t : ''
    if (!verifyQrToken(event.id, event.qrSecret, token)) {
      blocked = 'QR sudah berganti. Scan ulang QR yang tampil di layar.'
    }
  }
  if (!blocked && !open) {
    if (now < new Date(event.openAt)) {
      blocked = `Absen belum dibuka. Dibuka pukul ${formatTime(event.openAt)}.`
    } else if (event.status === 'closed' || now > new Date(event.closeAt)) {
      blocked = 'Absen sudah ditutup. Hubungi panitia.'
    } else {
      blocked = 'Absen belum dibuka oleh panitia.'
    }
  }

  const sessions = open ? await store.listSessions(event.id) : []
  const activeSession = pickActiveSession(sessions, now)
  const sessionBlocked = open && sessions.length > 0 && !activeSession
  const message = sessionBlocked
    ? 'Sesi absen sedang tidak dibuka. Hubungi panitia.'
    : blocked
  const ticket = !blocked && open && !sessionBlocked ? makeTicket(event.id, event.qrSecret) : null

  return (
    <main className="center-page">
      <div className="participant-card">
        <div className="event-banner">
          <h1>{event.title}</h1>
          <p>
            {formatDate(event.eventDate)} · {event.location || 'Kegiatan kampus'}
            {activeSession ? ` · Sesi ${activeSession.name}` : ''}
          </p>
        </div>
        <ConnectionStatus />
        {ticket ? (
          <div className="card">
            <AttendForm
              eventId={event.id}
              fields={event.formSchema}
              ticket={ticket}
              sessionId={activeSession?.id ?? null}
            />
          </div>
        ) : (
          <div className="card">
            <div className="alert alert-warning" role="alert">
              {message}
            </div>
            <p className="muted small">Hubungi panitia bila kamu merasa ini keliru.</p>
            <a
              className="btn btn-ghost btn-sm"
              href={`/a/${event.id}${typeof query.t === 'string' && query.t ? `?t=${encodeURIComponent(query.t)}` : ''}`}
            >
              Muat ulang halaman
            </a>
          </div>
        )}
        <p className="muted small center mt-2">Hadiria · absensi QR kegiatan kampus</p>
        <div className="center row" style={{ justifyContent: 'center' }}>
          <ThemeToggle />
          <InstallPrompt />
        </div>
      </div>
    </main>
  )
}
